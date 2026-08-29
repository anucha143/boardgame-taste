import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/current-user-avatar", () => ({
  CurrentUserAvatar: ({ displayName }: { displayName: string }) => (
    <span>{displayName.slice(0, 2)}</span>
  ),
}));

import { AccountMenu } from "@/components/account-menu";
import { DemoProvider } from "@/modules/demo/store";

function renderMenu() {
  return render(
    <>
      <button type="button">Before menu</button>
      <DemoProvider dataMode="fixture">
        <AccountMenu locale="en" />
      </DemoProvider>
      <button type="button">After menu</button>
    </>,
  );
}

describe("AccountMenu", () => {
  beforeEach(() => {
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      window.setTimeout(callback, 0),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("uses only current localized account routes and toggles on click", async () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Account menu" });

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("menuitem", { name: "My profile" }),
    ).toHaveAttribute("href", "/en/profile");
    expect(screen.getByRole("menuitem", { name: "My games" })).toHaveAttribute(
      "href",
      "/en/library",
    );
    expect(screen.getByRole("menuitem", { name: "Settings" })).toHaveAttribute(
      "href",
      "/en/settings",
    );

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("supports arrow focus, Escape, and outside pointer dismissal", async () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Account menu" });

    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const profile = await screen.findByRole("menuitem", { name: "My profile" });
    await waitFor(() => expect(profile).toHaveFocus());

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(trigger).toHaveFocus();
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("supports Enter, Space, Tab, and Shift+Tab without toggling closed", async () => {
    const user = userEvent.setup();
    renderMenu();
    const before = screen.getByRole("button", { name: "Before menu" });
    const trigger = screen.getByRole("button", { name: "Account menu" });

    before.focus();
    await user.tab();
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    await user.tab();
    const profile = screen.getByRole("menuitem", { name: "My profile" });
    expect(profile).toHaveFocus();
    await user.tab({ shift: true });
    expect(trigger).toHaveFocus();
    await user.tab({ shift: true });
    expect(before).toHaveFocus();
    await waitFor(() =>
      expect(trigger).toHaveAttribute("aria-expanded", "false"),
    );

    act(() => trigger.focus());
    fireEvent.keyDown(trigger, { key: "Enter" });
    await waitFor(() =>
      expect(
        screen.getByRole("menuitem", { name: "My profile" }),
      ).toHaveFocus(),
    );
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.keyDown(trigger, { key: " " });
    await waitFor(() =>
      expect(
        screen.getByRole("menuitem", { name: "My profile" }),
      ).toHaveFocus(),
    );
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });
});
