import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  getSession: vi.fn(),
  assurance: vi.fn(),
  signOut: vi.fn(),
  edgeApiFetch: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: mocks.getUser,
      getSession: mocks.getSession,
      signOut: mocks.signOut,
      mfa: { getAuthenticatorAssuranceLevel: mocks.assurance },
    },
  }),
}));
vi.mock("@/lib/edge-api.client", () => ({
  edgeApiFetch: mocks.edgeApiFetch,
}));

import { AccountDeletionPendingClient } from "./account-deletion-pending-client";

describe("AccountDeletionPendingClient", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "11111111-1111-4111-8111-111111111111" } },
      error: null,
    });
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "recovery-token" } },
      error: null,
    });
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    });
    mocks.edgeApiFetch.mockResolvedValue(
      Response.json({
        accountStatus: "deleting",
        onboardingCompletedAt: "2026-08-01T00:00:00Z",
        deletion: {
          requestId: "22222222-2222-4222-8222-222222222222",
          status: "requested",
          purgeAfter: "2026-10-01T00:00:00Z",
          canRestore: true,
        },
      }),
    );
  });

  it("replaces the blank settings state with an account deletion notice", async () => {
    render(<AccountDeletionPendingClient locale="en" />);

    expect(
      screen.getByRole("heading", {
        name: "Account deletion in progress",
      }),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Restore my account" }),
      ).toBeEnabled(),
    );
    expect(
      screen.getByText(/cannot create another account with this email/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/expected to finish after/i)).toBeInTheDocument();
    expect(mocks.edgeApiFetch).toHaveBeenCalledWith("/api/me/account", {
      cache: "no-store",
    });
  });

  it("does not let a fast device clock close a server-requested recovery", async () => {
    const clock = vi
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2100-01-01T00:00:00Z").getTime());

    render(<AccountDeletionPendingClient locale="en" />);

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Restore my account" }),
      ).toBeEnabled(),
    );
    clock.mockRestore();
  });

  it("retries only the already-confirmed permanent request and offers no recovery", async () => {
    const requestId = "22222222-2222-4222-8222-222222222222";
    mocks.edgeApiFetch
      .mockResolvedValueOnce(
        Response.json({
          accountStatus: "deleting",
          deletion: {
            requestId,
            status: "requested",
            mode: "permanent",
            canRestore: false,
            purgeAfter: "2026-09-01T00:00:00Z",
          },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ status: "pending" }, { status: 202 }),
      );
    render(<AccountDeletionPendingClient locale="en" />);
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await waitFor(() => expect(mocks.edgeApiFetch).toHaveBeenCalledTimes(2));
    expect(JSON.parse(mocks.edgeApiFetch.mock.calls[1]![1].body)).toEqual({
      mode: "retry-permanent",
      requestId,
    });
    expect(
      screen.queryByRole("button", { name: "Restore my account" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/30-day recovery/)).not.toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Deletion is still pending",
    );
  });

  it("disables restoration after account deletion has started", async () => {
    mocks.edgeApiFetch.mockResolvedValue(
      Response.json({
        accountStatus: "deleting",
        onboardingCompletedAt: "2026-08-01T00:00:00Z",
        deletion: {
          requestId: "22222222-2222-4222-8222-222222222222",
          status: "requested",
          purgeAfter: "2026-09-01T00:00:00Z",
          canRestore: false,
        },
      }),
    );

    render(<AccountDeletionPendingClient locale="en" />);

    await waitFor(() =>
      expect(mocks.edgeApiFetch).toHaveBeenCalledWith("/api/me/account", {
        cache: "no-store",
      }),
    );
    expect(
      screen.getByRole("button", { name: "Restore my account" }),
    ).toBeDisabled();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /could not restore this account/i,
    );
  });

  it("re-checks identity when recovery receives an expired-session response", async () => {
    mocks.getUser
      .mockResolvedValueOnce({
        data: { user: { id: "11111111-1111-4111-8111-111111111111" } },
        error: null,
      })
      .mockResolvedValueOnce({ data: { user: null }, error: null });
    mocks.edgeApiFetch
      .mockResolvedValueOnce(
        Response.json({
          accountStatus: "deleting",
          onboardingCompletedAt: "2026-08-01T00:00:00Z",
          deletion: {
            requestId: "22222222-2222-4222-8222-222222222222",
            status: "requested",
            purgeAfter: "2026-10-01T00:00:00Z",
            canRestore: true,
          },
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ error: { code: "AUTH_REQUIRED" } }, { status: 401 }),
      );

    render(<AccountDeletionPendingClient locale="en" />);

    const restore = await screen.findByRole("button", {
      name: "Restore my account",
    });
    await waitFor(() => expect(restore).toBeEnabled());
    const replace = vi.fn();
    vi.stubGlobal("window", {
      document: window.document,
      location: { origin: "http://localhost:3000", replace },
    });
    fireEvent.click(restore);

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(mocks.getUser).toHaveBeenCalledTimes(2);
    const destination = new URL(replace.mock.calls[0][0]);
    expect(destination.pathname).toBe("/en/auth/sign-in");
    expect(destination.searchParams.get("next")).toBe(
      "/en/settings?section=account&deletion=pending",
    );
  });
});
