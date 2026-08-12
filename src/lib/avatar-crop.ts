export type AvatarCrop = {
  zoom: number;
  positionX: number;
  positionY: number;
};

export type ImageSize = {
  width: number;
  height: number;
};

export type AvatarCropFrame = {
  sourceX: number;
  sourceY: number;
  sourceSize: number;
};

export function clampAvatarPosition(value: number) {
  return Math.min(100, Math.max(-100, value));
}

export function getRenderedImagePercent(size: ImageSize, zoom: number) {
  const safeZoom = Math.min(3, Math.max(1, zoom));
  const aspectRatio = size.width / size.height;
  if (aspectRatio >= 1) {
    return {
      width: aspectRatio * 100 * safeZoom,
      height: 100 * safeZoom,
    };
  }
  return {
    width: 100 * safeZoom,
    height: (1 / aspectRatio) * 100 * safeZoom,
  };
}

export function getAvatarCropFrame(
  size: ImageSize,
  crop: AvatarCrop,
): AvatarCropFrame {
  const zoom = Math.min(3, Math.max(1, crop.zoom));
  const baseScale = Math.max(1 / size.width, 1 / size.height);
  const renderedWidth = size.width * baseScale * zoom;
  const renderedHeight = size.height * baseScale * zoom;
  const maxOffsetX = Math.max(0, (renderedWidth - 1) / 2);
  const maxOffsetY = Math.max(0, (renderedHeight - 1) / 2);
  const offsetX = (clampAvatarPosition(crop.positionX) / 100) * maxOffsetX;
  const offsetY = (clampAvatarPosition(crop.positionY) / 100) * maxOffsetY;
  const renderedScale = baseScale * zoom;
  const sourceSize = 1 / renderedScale;
  const sourceX = (maxOffsetX - offsetX) / renderedScale;
  const sourceY = (maxOffsetY - offsetY) / renderedScale;

  return { sourceX, sourceY, sourceSize };
}
