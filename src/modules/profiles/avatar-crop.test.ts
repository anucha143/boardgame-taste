import { expect, it } from "vitest";
import { avatarCrop } from "./avatar-crop";

it("centers landscape and portrait photos without stretching", () => {
  expect(avatarCrop(1200, 800, 1, 0.5, 0.5)).toEqual({
    size: 800,
    left: 200,
    top: 0,
  });
  expect(avatarCrop(800, 1200, 1, 0.5, 0.5)).toEqual({
    size: 800,
    left: 0,
    top: 200,
  });
});
it("zooms and bounds drag positions so no blank image edges can be exported", () => {
  expect(avatarCrop(1200, 800, 2, 1, 0)).toEqual({
    size: 400,
    left: 800,
    top: 0,
  });
  expect(avatarCrop(600, 600, 10, -2, 3)).toEqual({
    size: 200,
    left: 0,
    top: 400,
  });
});
