import { render } from "@testing-library/react";
import type { ImgHTMLAttributes } from "react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: (
    props: ImgHTMLAttributes<HTMLImageElement> & {
      fill?: boolean;
      priority?: boolean;
    },
  ) => {
    const { fill, priority, ...imageProps } = props;
    void fill;
    void priority;
    return createElement("img", { alt: "", ...imageProps });
  },
}));

import { GameCover } from "@/components/game-cover";

const game = {
  title: "Cascadia",
  imageUrl: "https://cf.geekdo-images.com/cascadia__original/pic.jpg",
  thumbnailUrl: "https://cf.geekdo-images.com/cascadia__small/pic.jpg",
};

describe("GameCover", () => {
  it("uses direct-origin thumbnails for compact previews", () => {
    const { container } = render(
      <GameCover game={game} preferThumbnail priorityTitle />,
    );

    const images = [...container.querySelectorAll("img")];
    expect(images).toHaveLength(2);
    for (const image of images) {
      expect(image).toHaveAttribute("src", game.thumbnailUrl);
      expect(image).not.toHaveAttribute("src", game.imageUrl);
    }
  });

  it("keeps the original image as the default detail source", () => {
    const { container } = render(<GameCover game={game} priorityTitle />);

    for (const image of container.querySelectorAll("img")) {
      expect(image).toHaveAttribute("src", game.imageUrl);
    }
  });
});
