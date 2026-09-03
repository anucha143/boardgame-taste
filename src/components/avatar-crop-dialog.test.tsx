import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AvatarCropDialog } from "./avatar-crop-dialog";
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it("discards an encoded crop after its account/dialog unmounts", async () => {
  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:photo"),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  let finish: BlobCallback | undefined;
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
    (callback) => {
      finish = callback;
    },
  );
  const onSave = vi.fn();
  const view = render(
    <AvatarCropDialog
      file={new File(["photo"], "photo.png", { type: "image/png" })}
      onCancel={vi.fn()}
      onSave={onSave}
    />,
  );
  const image = screen.getByAltText("Your photo crop preview");
  Object.defineProperties(image, {
    naturalWidth: { value: 800 },
    naturalHeight: { value: 600 },
  });
  fireEvent.load(image);
  fireEvent.click(screen.getByRole("button", { name: "Save photo" }));
  expect(finish).toBeDefined();
  view.unmount();
  await act(async () => {
    finish?.(new Blob(["crop"], { type: "image/webp" }));
  });
  expect(onSave).not.toHaveBeenCalled();
});
