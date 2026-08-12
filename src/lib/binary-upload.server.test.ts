// @vitest-environment node

import { describe, expect, it } from "vitest";

import { createBinaryBlob } from "./binary-upload.server";

describe("createBinaryBlob", () => {
  it("preserves arbitrary high-bit bytes without UTF-8 replacement", async () => {
    const source = Uint8Array.from([
      0x52, 0x49, 0x46, 0x46, 0xf3, 0x9a, 0x80, 0xff, 0x57, 0x45, 0x42, 0x50,
    ]);

    const blob = createBinaryBlob(source, "image/webp");
    const stored = new Uint8Array(await blob.arrayBuffer());

    expect(blob.type).toBe("image/webp");
    expect(stored).toEqual(source);
  });
});
