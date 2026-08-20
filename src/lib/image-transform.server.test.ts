import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  normalizeWebpForImageResponse,
  sanitizeAvatarImage,
} from "./image-transform.server";

const mocks = vi.hoisted(() => ({
  getCloudflareContext: vi.fn(),
}));

vi.mock("@opennextjs/cloudflare", () => ({
  getCloudflareContext: mocks.getCloudflareContext,
}));

function imageBinding({
  format = "image/png",
  width = 800,
  height = 600,
  output = new Uint8Array([1, 2, 3]),
} = {}) {
  const response = vi.fn(() => new Response(output));
  const result = { response };
  const transformer = {
    transform: vi.fn(),
    output: vi.fn().mockResolvedValue(result),
  };
  transformer.transform.mockReturnValue(transformer);
  const binding = {
    info: vi.fn().mockResolvedValue({
      format,
      fileSize: 100,
      width,
      height,
    }),
    input: vi.fn(() => transformer),
  };
  mocks.getCloudflareContext.mockReturnValue({
    env: { IMAGES: binding },
  });
  return { binding, transformer };
}

describe("Cloudflare image transformations", () => {
  beforeEach(() => vi.clearAllMocks());

  it("validates and normalizes an avatar with the Images binding", async () => {
    const { transformer } = imageBinding();

    await expect(
      sanitizeAvatarImage(new Uint8Array([137, 80, 78, 71]).buffer, 4096),
    ).resolves.toEqual(new Uint8Array([1, 2, 3]));
    expect(transformer.transform).toHaveBeenCalledWith({
      width: 512,
      height: 512,
      fit: "cover",
      gravity: "auto",
    });
    expect(transformer.output).toHaveBeenCalledWith({
      format: "image/webp",
      quality: 82,
      anim: false,
    });
  });

  it("rejects unsupported or oversized avatar input before transform", async () => {
    imageBinding({ format: "image/gif", width: 5000 });

    await expect(
      sanitizeAvatarImage(new Uint8Array([1]).buffer, 4096),
    ).rejects.toThrow("AVATAR_IMAGE_INVALID");
  });

  it("fails closed when the Worker image binding is missing", async () => {
    mocks.getCloudflareContext.mockReturnValue({ env: {} });

    await expect(
      sanitizeAvatarImage(new Uint8Array([1]).buffer, 4096),
    ).rejects.toThrow("CLOUDFLARE_IMAGES_BINDING_MISSING");
  });

  it("normalizes a WebP card image to a single-frame PNG", async () => {
    const { transformer } = imageBinding();

    await expect(
      normalizeWebpForImageResponse(new Uint8Array([1, 2])),
    ).resolves.toEqual(new Uint8Array([1, 2, 3]));
    expect(transformer.output).toHaveBeenCalledWith({
      format: "image/png",
      anim: false,
    });
  });
});
