import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AvatarUploader } from "@/components/avatar-uploader";
import { DemoProvider } from "@/modules/demo/store";
import { AVATAR_PRESETS } from "@/modules/profiles/avatar-presets";

describe("AvatarUploader presets", () => {
  it("offers all five characters and selects one in fixture mode", async () => {
    const onAvatarUrlChange = vi.fn();
    render(
      <DemoProvider dataMode="fixture">
        <AvatarUploader
          locale="en"
          displayName="Player"
          onAvatarUrlChange={onAvatarUrlChange}
        />
      </DemoProvider>,
    );

    expect(screen.getByText("Choose a character")).toBeInTheDocument();
    for (const preset of AVATAR_PRESETS) {
      expect(
        screen.getByRole("button", { name: preset.name }),
      ).toBeInTheDocument();
    }

    const capybara = screen.getByRole("button", {
      name: "Capybara strategist",
    });
    await waitFor(() => expect(capybara).toBeEnabled());
    await userEvent.click(capybara);

    expect(capybara).toHaveAttribute("aria-pressed", "true");
    expect(onAvatarUrlChange).toHaveBeenLastCalledWith(
      "/images/avatars/capybara-strategist.webp",
    );
  });
});
