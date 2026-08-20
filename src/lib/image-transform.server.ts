import { getCloudflareContext } from "@opennextjs/cloudflare";

const SUPPORTED_FORMATS = new Set(["jpeg", "png", "webp"]);

function imageStream(input: ArrayBuffer | Uint8Array) {
  const bytes =
    input instanceof ArrayBuffer
      ? new Uint8Array(input.slice(0))
      : Uint8Array.from(input);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

function cloudflareImageRuntime() {
  try {
    return {
      active: true as const,
      images: getCloudflareContext().env.IMAGES,
    };
  } catch {
    return { active: false as const };
  }
}

function normalizedFormat(format: string) {
  const value = format.toLowerCase().replace(/^image\//, "");
  return value === "jpg" ? "jpeg" : value;
}

export async function sanitizeAvatarImage(
  input: ArrayBuffer,
  maxDimension: number,
) {
  const cloudflare = cloudflareImageRuntime();
  if (cloudflare.active) {
    if (!cloudflare.images) {
      throw new Error("CLOUDFLARE_IMAGES_BINDING_MISSING");
    }
    const images = cloudflare.images;
    const info = await images.info(imageStream(input));
    const format = normalizedFormat(info.format);
    if (
      !("width" in info) ||
      !SUPPORTED_FORMATS.has(format) ||
      !info.width ||
      !info.height ||
      info.width > maxDimension ||
      info.height > maxDimension
    ) {
      throw new Error("AVATAR_IMAGE_INVALID");
    }
    const transformed = await images
      .input(imageStream(input))
      .transform({
        width: 512,
        height: 512,
        fit: "cover",
        gravity: "auto",
      })
      .output({ format: "image/webp", quality: 82, anim: false });
    return new Uint8Array(await transformed.response().arrayBuffer());
  }

  const { default: sharp } = await import("sharp");
  const image = sharp(Buffer.from(input), {
    animated: false,
    failOn: "warning",
    limitInputPixels: maxDimension * maxDimension,
  });
  const metadata = await image.metadata();
  if (
    !metadata.format ||
    !SUPPORTED_FORMATS.has(metadata.format) ||
    !metadata.width ||
    !metadata.height ||
    metadata.width > maxDimension ||
    metadata.height > maxDimension ||
    (metadata.pages ?? 1) !== 1
  ) {
    throw new Error("AVATAR_IMAGE_INVALID");
  }
  return image
    .rotate()
    .resize(512, 512, { fit: "cover", position: "attention" })
    .webp({ quality: 82, effort: 4 })
    .toBuffer();
}

export async function normalizeWebpForImageResponse(input: Uint8Array) {
  const cloudflare = cloudflareImageRuntime();
  if (cloudflare.active) {
    if (!cloudflare.images) {
      throw new Error("CLOUDFLARE_IMAGES_BINDING_MISSING");
    }
    const images = cloudflare.images;
    const transformed = await images
      .input(imageStream(input))
      .output({ format: "image/png", anim: false });
    return new Uint8Array(await transformed.response().arrayBuffer());
  }

  const { default: sharp } = await import("sharp");
  return sharp(Buffer.from(input), {
    animated: false,
    failOn: "warning",
    limitInputPixels: 4096 * 4096,
  })
    .png({ compressionLevel: 9, effort: 3 })
    .toBuffer();
}
