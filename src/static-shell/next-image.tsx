import type { CSSProperties, ImgHTMLAttributes } from "react";

type StaticImageSource = string | { src: string };
type StaticImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "height" | "src" | "width"
> & {
  src: StaticImageSource;
  width?: number | `${number}`;
  height?: number | `${number}`;
  fill?: boolean;
  priority?: boolean;
};

export default function StaticImage({
  src,
  alt,
  fill = false,
  priority = false,
  style,
  ...props
}: StaticImageProps) {
  const fillStyle: CSSProperties | undefined = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        ...style,
      }
    : style;
  return (
    // This standalone bundle intentionally uses origin images and never the
    // dynamic Next image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={typeof src === "string" ? src : src.src}
      alt={alt}
      loading={priority ? "eager" : (props.loading ?? "lazy")}
      fetchPriority={priority ? "high" : props.fetchPriority}
      style={fillStyle}
    />
  );
}
