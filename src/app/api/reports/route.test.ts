import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";
import { POST } from "./route";
const insert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), info: vi.fn() } }));
vi.mock("@/lib/rate-limit.server", () => ({ consumeRateLimit: async () => true }));
vi.mock("@/lib/supabase/auth.server", () => ({ getAuthenticatedUser: async () => ({ user: { id: "owner-id" } }) }));
vi.mock("@/lib/supabase/admin.server", () => ({ createAdminClient: () => ({ from: () => {
  const query = { select: () => query, eq: () => query, in: () => query, maybeSingle: async () => ({ data: { user_id: "owner-id" }, error: null }), insert };
  return query;
} }) }));
it("rejects a self report before creating a moderation record", async () => {
  const response = await POST(new NextRequest("https://example.test/api/reports", { method: "POST", headers: { origin: "https://example.test", "content-type": "application/json" }, body: JSON.stringify({ username: "owner", reason: "spam", details: "" }) }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "REPORT_SELF_NOT_ALLOWED" } });
  expect(insert).not.toHaveBeenCalled();
});
