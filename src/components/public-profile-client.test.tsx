import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { PublicProfileClient } from "./public-profile-client";
const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/edge-api.client", () => ({ edgeApiFetch: request }));
vi.mock("@/lib/client-page-metadata", () => ({
  useClientPageMetadata: vi.fn(),
}));
vi.mock("./profile-view", () => ({ ProfileView: () => <p>Loaded profile</p> }));
it("distinguishes temporary errors from missing profiles and lets the user retry", async () => {
  request
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(
      Response.json({
        data: { username: "owner", displayName: "Owner", visibility: "public" },
      }),
    );
  render(<PublicProfileClient locale="en" username="owner" />);
  expect(
    await screen.findByText("We could not load this profile"),
  ).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Loaded profile")).toBeVisible();
});
it("explains unavailable links without treating them as temporary failures", async () => {
  request.mockResolvedValueOnce(Response.json({}, { status: 404 }));
  render(<PublicProfileClient locale="en" username="missing" />);
  expect(await screen.findByText("Profile unavailable")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});
