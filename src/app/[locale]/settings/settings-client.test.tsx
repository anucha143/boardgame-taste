import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { INITIAL_PROFILE } from "@/modules/demo/data";

const store = vi.hoisted(() => ({
  profile: null as unknown,
  hydrated: true,
  dataMode: "fixture" as const,
  library: [],
  plays: [],
  hiddenRecommendations: [],
  updateProfile: vi.fn(),
  resetDemo: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => store,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@/components/avatar-uploader", () => ({
  AvatarUploader: () => <div>Avatar uploader</div>,
}));

import { SettingsClient } from "./settings-client";

describe("SettingsClient minimal profile fields", () => {
  it("does not collect location, time zone, invitations, or contact links", async () => {
    store.profile = { ...INITIAL_PROFILE };
    render(<SettingsClient locale="en" />);

    await waitFor(() =>
      expect(screen.getByLabelText("Display name")).toBeInTheDocument(),
    );
    expect(
      screen.queryByLabelText("Province or broad area"),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Time zone")).not.toBeInTheDocument();
    expect(screen.queryByText("Contact options")).not.toBeInTheDocument();
    expect(
      screen.queryByText("I’m open to invitations to play"),
    ).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Privacy and visibility" }),
    );
    expect(screen.queryByText("Broad area")).not.toBeInTheDocument();
    expect(screen.queryByText("Contact options")).not.toBeInTheDocument();
  });
});
