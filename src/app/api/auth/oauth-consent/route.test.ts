// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { verifyOAuthConsentTicket } from "@/modules/auth/oauth-consent.server";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
}));

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/request-security", () => ({
  isSameOriginMutation: mocks.isSameOriginMutation,
}));

import { POST } from "./route";

function request(body: unknown) {
  return new NextRequest(
    "https://boardgametaste.example/api/auth/oauth-consent",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://boardgametaste.example",
      },
      body: JSON.stringify(body),
    },
  );
}

describe("POST /api/auth/oauth-consent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.isSameOriginMutation.mockReturnValue(true);
  });

  it("issues a short-lived provider-bound ticket after explicit consent", async () => {
    const response = await POST(
      request({ provider: "google", agreementsAccepted: true }),
    );
    const payload = (await response.json()) as { ticket: string };

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(verifyOAuthConsentTicket(payload.ticket, "google")).not.toBeNull();
    expect(verifyOAuthConsentTicket(payload.ticket, "facebook")).toBeNull();
  });

  it("rejects missing consent before issuing a ticket", async () => {
    const response = await POST(request({ provider: "google" }));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "AUTH_INPUT_INVALID",
    });
  });

  it("fails closed when the request origin is not trusted", async () => {
    mocks.isSameOriginMutation.mockReturnValue(false);

    const response = await POST(
      request({ provider: "google", agreementsAccepted: true }),
    );

    expect(response.status).toBe(403);
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
  });
});
