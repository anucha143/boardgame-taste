import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ReportForm } from "./report-form";
const state = vi.hoisted(() => ({ authenticated: true, hydrated: true, dataMode: "supabase", profile: { username: "owner" } }));
const request = vi.hoisted(() => vi.fn(async () => Response.json({ reference: "TEST-123" }, { status: 201 })));
vi.mock("@/modules/demo/store", () => ({ useDemoStore: () => state }));
vi.mock("@/lib/edge-api.client", () => ({ edgeApiFetch: request }));
beforeEach(() => { request.mockClear(); });
it("blocks a direct report link for your own profile", () => {
  render(<ReportForm locale="en" username="OWNER" />);
  expect(screen.getByText("This is your profile")).toBeVisible();
  expect(screen.queryByRole("button", { name: /Submit/ })).toBeNull();
  expect(request).not.toHaveBeenCalled();
});
it("uses the authenticated API helper when reporting another profile", async () => {
  render(<ReportForm locale="en" username="someone-else" />);
  fireEvent.click(screen.getByRole("radio", { name: /spam/i }));
  fireEvent.click(screen.getByRole("button", { name: /report/i }));
  await waitFor(() => expect(request).toHaveBeenCalledWith("/api/reports", expect.objectContaining({ method: "POST" })));
  expect(await screen.findByText("TEST-123", { exact: true })).toBeVisible();
});
