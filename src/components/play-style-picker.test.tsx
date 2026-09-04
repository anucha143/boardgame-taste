import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { PlayStylePicker } from "./play-style-picker";
import type { ProfilePlayStyle } from "@/modules/demo/types";

function TestPicker() {
  const [value, setValue] = useState<ProfilePlayStyle[]>([
    "social",
    "strategic",
    "cooperative",
  ]);
  return <PlayStylePicker locale="en" value={value} onChange={setValue} />;
}

describe("PlayStylePicker", () => {
  it("reorders the ranked styles and enforces the three-style limit", async () => {
    const user = userEvent.setup();
    render(<TestPicker />);

    expect(screen.getByLabelText("Party")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Move Social down" }));

    const ranked = screen
      .getAllByRole("listitem")
      .map((item) => item.textContent?.replaceAll(/\s/g, ""));
    expect(ranked).toEqual(["1Strategic", "2Social", "3Cooperative"]);

    await user.click(screen.getByLabelText("Cooperative"));
    expect(screen.getByLabelText("Party")).toBeEnabled();
  });
});
