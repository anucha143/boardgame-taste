import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ProfileSafetyActions } from "./profile-safety-actions";
const state = vi.hoisted(() => ({
  authenticated: true,
  hydrated: true,
  dataMode: "supabase",
  profile: { username: "OWNER" },
}));
const request = vi.hoisted(() =>
  vi.fn(async () => Response.json({ blocked: false })),
);
vi.mock("@/modules/demo/store", () => ({ useDemoStore: () => state }));
vi.mock("@/lib/edge-api.client", () => ({ edgeApiFetch: request }));
beforeEach(() => {
  state.hydrated = true;
  state.profile.username = "OWNER";
  request.mockClear();
});
it("replaces self moderation actions with account controls without fetching block state", () => {
  render(<ProfileSafetyActions locale="en" username="owner" />);
  expect(screen.queryByText("Report profile")).toBeNull();
  expect(screen.queryByText("Block profile")).toBeNull();
  expect(screen.getByRole("link", { name: "Edit profile" })).toHaveAttribute(
    "href",
    "/en/settings?section=profile",
  );
  expect(request).not.toHaveBeenCalled();
});
it("does not flash moderation controls before account hydration", () => {
  state.hydrated = false;
  render(<ProfileSafetyActions locale="en" username="visitor" />);
  expect(screen.queryByText("Report profile")).toBeNull();
  expect(request).not.toHaveBeenCalled();
});
it("keeps reporting and blocking available for another profile", () => {
  render(<ProfileSafetyActions locale="en" username="visitor" />);
  expect(screen.getByRole("link", { name: "Report profile" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Block profile" })).toBeVisible();
});
