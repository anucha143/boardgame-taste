import { describe, expect, it } from "vitest";

import {
  clampAvatarPosition,
  getAvatarCropFrame,
  getRenderedImagePercent,
} from "./avatar-crop";

describe("avatar crop geometry", () => {
  it("covers a circular viewport without exposing the canvas", () => {
    expect(getRenderedImagePercent({ width: 1600, height: 900 }, 1)).toEqual({
      width: 177.77777777777777,
      height: 100,
    });
    expect(getRenderedImagePercent({ width: 900, height: 1600 }, 1)).toEqual({
      width: 100,
      height: 177.77777777777777,
    });
  });

  it("moves the source crop across a landscape image", () => {
    const left = getAvatarCropFrame(
      { width: 1600, height: 900 },
      { zoom: 1, positionX: 100, positionY: 0 },
    );
    const center = getAvatarCropFrame(
      { width: 1600, height: 900 },
      { zoom: 1, positionX: 0, positionY: 0 },
    );
    const right = getAvatarCropFrame(
      { width: 1600, height: 900 },
      { zoom: 1, positionX: -100, positionY: 0 },
    );

    expect(left.sourceX).toBeCloseTo(0);
    expect(center.sourceX).toBeCloseTo(350);
    expect(right.sourceX).toBeCloseTo(700);
    expect(center.sourceSize).toBeCloseTo(900);
  });

  it("keeps a zoomed crop inside the source image", () => {
    const frame = getAvatarCropFrame(
      { width: 1200, height: 1800 },
      { zoom: 2.5, positionX: -250, positionY: 250 },
    );

    expect(frame.sourceX).toBeGreaterThanOrEqual(0);
    expect(frame.sourceY).toBeGreaterThanOrEqual(0);
    expect(frame.sourceX + frame.sourceSize).toBeLessThanOrEqual(1200);
    expect(frame.sourceY + frame.sourceSize).toBeLessThanOrEqual(1800);
    expect(clampAvatarPosition(-250)).toBe(-100);
    expect(clampAvatarPosition(250)).toBe(100);
  });
});
