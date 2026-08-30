import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const mockedStore = vi.hoisted(() => ({
  authenticated: false,
  dataMode: "supabase",
  hydrated: true,
}));

vi.mock("@/modules/demo/store", () => ({
  useDemoStore: () => mockedStore,
}));

import { ProtectedSessionBoundary } from "@/components/protected-session-boundary";

describe("ProtectedSessionBoundary", () => {
  afterEach(() => {
    mockedStore.authenticated = false;
    mockedStore.dataMode = "supabase";
    mockedStore.hydrated = true;
    window.history.replaceState({}, "", "/");
  });

  it("unmounts private content and redirects an invalidated session", async () => {
    const onSessionMissing = vi.fn();
    window.history.replaceState({}, "", "/en/settings?section=account");

    render(
      <ProtectedSessionBoundary locale="en" onSessionMissing={onSessionMissing}>
        <p>Private account data</p>
      </ProtectedSessionBoundary>,
    );

    expect(screen.queryByText("Private account data")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(onSessionMissing).toHaveBeenCalledWith(
        "/en/auth/sign-in?next=%2Fen%2Fsettings%3Fsection%3Daccount",
      ),
    );
  });

  it("keeps content mounted for an authenticated session", () => {
    mockedStore.authenticated = true;

    render(
      <ProtectedSessionBoundary locale="en">
        <p>Private account data</p>
      </ProtectedSessionBoundary>,
    );

    expect(screen.getByText("Private account data")).toBeInTheDocument();
  });
});
