// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  after: vi.fn(),
  consumeRateLimit: vi.fn(),
  createAdminClient: vi.fn(),
  downloadArtifact: vi.fn(),
  ensureArtifact: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  processForUser: vi.fn(),
  queueArtifact: vi.fn(),
}));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: mocks.after,
}));
vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));
vi.mock("@/lib/supabase/auth.server", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));
vi.mock("@/modules/profiles/social-artifact.server", () => ({
  downloadProfileSocialArtifact: mocks.downloadArtifact,
  ensureProfileSocialArtifact: mocks.ensureArtifact,
  processProfileSocialArtifactForUser: mocks.processForUser,
  queueProfileSocialArtifact: mocks.queueArtifact,
}));

import { GET, POST } from "./route";

function request(method = "GET", headers?: HeadersInit) {
  return new NextRequest(
    "https://boardgametaste.example/api/profiles/tablefriend/share-card",
    { method, headers },
  );
}

function context(username = "tablefriend") {
  return { params: Promise.resolve({ username }) };
}

function ownerLookup(
  userId: string | null = "00000000-0000-4000-8000-000000000001",
) {
  const query = {
    select: vi.fn(),
    eq: vi.fn(),
    in: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue({
      data: userId ? { user_id: userId } : null,
      error: null,
    }),
  };
  query.select.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.in.mockReturnValue(query);
  return { from: vi.fn().mockReturnValue(query) };
}

describe("profile social artifact route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.downloadArtifact.mockResolvedValue(new Blob(["png"]));
    mocks.ensureArtifact.mockResolvedValue(2);
    mocks.createAdminClient.mockReturnValue(ownerLookup());
    mocks.getAuthenticatedUser.mockResolvedValue({
      user: { id: "00000000-0000-4000-8000-000000000001" },
      supabase: {},
    });
    mocks.queueArtifact.mockResolvedValue(2);
    mocks.processForUser.mockResolvedValue({ generated: 1 });
  });

  it("rate-limits delivery before profile or storage reads", async () => {
    mocks.consumeRateLimit.mockResolvedValue(false);

    const response = await GET(request(), context());

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("600");
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
    expect(mocks.downloadArtifact).not.toHaveBeenCalled();
  });

  it("returns only a current pre-generated private artifact", async () => {
    const response = await GET(request(), context());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(await response.text()).toBe("png");
    expect(mocks.downloadArtifact).toHaveBeenCalledWith(
      expect.anything(),
      "tablefriend",
      "https://boardgametaste.example",
    );
  });

  it("reports pending without rendering in the GET request", async () => {
    mocks.downloadArtifact.mockResolvedValue(null);

    const response = await GET(request(), context());

    expect(response.status).toBe(202);
    expect(response.headers.get("retry-after")).toBe("10");
    expect(mocks.ensureArtifact).toHaveBeenCalledWith(
      expect.anything(),
      "00000000-0000-4000-8000-000000000001",
      "delivery_projection_mismatch",
    );
    expect(mocks.queueArtifact).not.toHaveBeenCalled();
  });

  it("coalesces repeated delivery misses through the ensure boundary", async () => {
    mocks.downloadArtifact.mockResolvedValue(null);

    const first = await GET(request(), context());
    const second = await GET(request(), context());

    expect(first.status).toBe(202);
    expect(second.status).toBe(202);
    expect(mocks.ensureArtifact).toHaveBeenCalledTimes(2);
    expect(mocks.queueArtifact).not.toHaveBeenCalled();
  });

  it("rechecks current public visibility before storage delivery", async () => {
    mocks.createAdminClient.mockReturnValue(ownerLookup(null));

    const response = await GET(request(), context());

    expect(response.status).toBe(404);
    expect(mocks.downloadArtifact).not.toHaveBeenCalled();
  });

  it("rejects cross-origin generation before authentication", async () => {
    const response = await POST(
      request("POST", {
        origin: "https://evil.example",
        "sec-fetch-site": "cross-site",
      }),
      context(),
    );

    expect(response.status).toBe(403);
    expect(mocks.getAuthenticatedUser).not.toHaveBeenCalled();
  });

  it("allows only the MFA-validated owner to enqueue generation", async () => {
    const response = await POST(
      request("POST", { origin: "https://boardgametaste.example" }),
      context(),
    );

    expect(response.status).toBe(202);
    expect(response.headers.get("retry-after")).toBe("2");
    expect(await response.json()).toEqual({ queued: true, generation: 2 });
    expect(mocks.queueArtifact).toHaveBeenCalledWith(
      expect.anything(),
      "00000000-0000-4000-8000-000000000001",
      "owner_request",
    );
    expect(mocks.after).toHaveBeenCalledOnce();
  });

  it("hides another user's generation endpoint", async () => {
    mocks.createAdminClient.mockReturnValue(
      ownerLookup("00000000-0000-4000-8000-000000000002"),
    );

    const response = await POST(
      request("POST", { origin: "https://boardgametaste.example" }),
      context(),
    );

    expect(response.status).toBe(404);
    expect(mocks.queueArtifact).not.toHaveBeenCalled();
  });
});
