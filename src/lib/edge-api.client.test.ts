import { afterEach, describe, expect, it, vi } from "vitest";
import { edgeApiFetch } from "./edge-api.client";
const session = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth: { getSession: session } }),
}));
afterEach(() => vi.unstubAllGlobals());
describe("account-bound requests", () => {
  it("never sends a previous account's upload with the new account's token", async () => {
    session.mockResolvedValue({
      data: { session: { user: { id: "account-b" }, access_token: "token-b" } },
    });
    const fetchMock = vi.fn().mockResolvedValue(new Response());
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      edgeApiFetch("/api/me/avatar", { method: "POST" }, "account-a"),
    ).rejects.toThrow("account changed");
    expect(fetchMock).not.toHaveBeenCalled();
    await edgeApiFetch("/api/me/avatar", { method: "POST" }, "account-b");
    expect(fetchMock.mock.calls[0][1].headers.get("authorization")).toBe(
      "Bearer token-b",
    );
  });
});
