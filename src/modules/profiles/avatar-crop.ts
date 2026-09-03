export function avatarCrop(
  width: number,
  height: number,
  zoom: number,
  x: number,
  y: number,
) {
  const size = Math.min(width, height) / Math.max(1, Math.min(3, zoom));
  return {
    size,
    left: (width - size) * Math.max(0, Math.min(1, x)),
    top: (height - size) * Math.max(0, Math.min(1, y)),
  };
}
