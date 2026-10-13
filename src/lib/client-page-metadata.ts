"use client";

import { useEffect } from "react";

/** Update the existing static shell head without creating conflicting tags. */
export function useClientPageMetadata({
  title,
  description,
  path,
  index = true,
}: {
  title?: string;
  description?: string;
  path: string;
  index?: boolean;
}) {
  useEffect(() => {
    if (!title) return;
    const previousTitle = document.title;
    const cleanups: Array<() => void> = [];
    function setTag(selector: string, attributes: Record<string, string>) {
      const previous = document.head.querySelector(selector);
      const saved = previous?.cloneNode(true);
      const element =
        previous ??
        document.createElement(selector.startsWith("link") ? "link" : "meta");
      for (const [name, value] of Object.entries(attributes))
        element.setAttribute(name, value);
      if (!previous) document.head.append(element);
      cleanups.push(() => {
        if (saved) element.replaceWith(saved);
        else element.remove();
      });
    }
    const url = new URL(
      path,
      process.env.NEXT_PUBLIC_SITE_URL || window.location.origin,
    ).href;
    document.title = `${title} · BoardgameTaste`;
    setTag('link[rel="canonical"]', { rel: "canonical", href: url });
    setTag('meta[name="description"]', {
      name: "description",
      content: description ?? "",
    });
    setTag('meta[name="robots"]', {
      name: "robots",
      content: index ? "index, follow" : "noindex, nofollow",
    });
    for (const [property, content] of Object.entries({
      "og:title": document.title,
      "og:description": description ?? "",
      "og:url": url,
    })) {
      setTag(`meta[property="${property}"]`, { property, content });
    }
    return () => {
      document.title = previousTitle;
      cleanups.reverse().forEach((cleanup) => cleanup());
    };
  }, [title, description, path, index]);
}
