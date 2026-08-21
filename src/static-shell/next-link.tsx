import type { AnchorHTMLAttributes, ReactNode } from "react";

type StaticLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  children?: ReactNode;
  href: string | URL;
  prefetch?: boolean;
  replace?: boolean;
  scroll?: boolean;
};

export default function StaticLink({
  href,
  prefetch: _prefetch,
  replace: _replace,
  scroll: _scroll,
  ...props
}: StaticLinkProps) {
  void _prefetch;
  void _replace;
  void _scroll;

  return <a href={String(href)} {...props} />;
}
