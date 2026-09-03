import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EmailAuthForm } from "./sign-in-form";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resend: vi.fn(),
  signInWithOAuth: vi.fn(),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ auth }),
}));

describe("EmailAuthForm Supabase browser auth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.signInWithPassword.mockResolvedValue({
      data: { session: null },
      error: new Error("invalid"),
    });
    auth.signUp.mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });
    auth.resend.mockResolvedValue({ data: {}, error: null });
    auth.signInWithOAuth.mockResolvedValue({
      data: { url: null },
      error: new Error("provider unavailable"),
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows password requirements only while creating an account", () => {
    const { rerender } = render(
      <EmailAuthForm locale="en" dataMode="supabase" intent="sign-in" />,
    );

    expect(
      screen.queryByText(/Use at least 8 characters/),
    ).not.toBeInTheDocument();
    expect(document.querySelector("#sign-in-password")).not.toHaveAttribute(
      "aria-describedby",
    );

    rerender(
      <EmailAuthForm locale="en" dataMode="supabase" intent="sign-up" />,
    );
    expect(screen.getByText(/Use at least 8 characters/)).toBeInTheDocument();
    expect(document.querySelector("#sign-up-password")).toHaveAttribute(
      "aria-describedby",
      "sign-up-password-hint",
    );
  });

  it("signs in through the Supabase browser client without an auth proxy", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    render(<EmailAuthForm locale="en" dataMode="supabase" intent="sign-in" />);

    await userEvent.type(
      screen.getByLabelText("Email address"),
      "player@example.com",
    );
    await userEvent.type(
      document.querySelector("#sign-in-password")!,
      "StrongPass1",
    );
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() =>
      expect(auth.signInWithPassword).toHaveBeenCalledWith({
        email: "player@example.com",
        password: "StrongPass1",
      }),
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("creates an email account directly with versioned consent metadata", async () => {
    render(<EmailAuthForm locale="en" dataMode="supabase" intent="sign-up" />);

    await userEvent.type(
      screen.getByLabelText("Email address"),
      "new-player@example.com",
    );
    await userEvent.type(
      document.querySelector("#sign-up-password")!,
      "StrongPass1",
    );
    await userEvent.type(
      document.querySelector("#sign-up-password-confirmation")!,
      "StrongPass1",
    );
    await userEvent.click(screen.getByLabelText(/I agree to and acknowledge/));
    await userEvent.click(
      screen.getByRole("button", { name: "Create account" }),
    );

    await expect(
      screen.findByRole("heading", { name: "Confirm your email" }),
    ).resolves.toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: "Used this email before? Sign in to restore the existing account.",
      }),
    ).toHaveAttribute("href", "/en/auth/sign-in");
    expect(auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "new-player@example.com",
        password: "StrongPass1",
        options: expect.objectContaining({
          data: expect.objectContaining({
            terms_version: "2026-07-30",
            privacy_version: "2026-07-30",
          }),
        }),
      }),
    );
  });

  it("uses only the consent-ticket API before starting OAuth in the browser", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ ticket: "signed-ticket" }), {
        headers: { "content-type": "application/json" },
      }),
    );
    render(<EmailAuthForm locale="en" dataMode="supabase" intent="sign-up" />);

    await userEvent.click(screen.getByLabelText(/I agree to and acknowledge/));
    await userEvent.click(screen.getByRole("button", { name: "Google" }));

    await waitFor(() => expect(auth.signInWithOAuth).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/oauth-consent",
      expect.objectContaining({ method: "POST" }),
    );
    const options = auth.signInWithOAuth.mock.calls[0]?.[0]?.options;
    const redirect = new URL(options.redirectTo);
    expect(options.skipBrowserRedirect).toBe(true);
    expect(redirect.pathname).toBe("/en/auth/callback");
    expect(redirect.searchParams.get("consent")).toBe("signed-ticket");
  });
});
