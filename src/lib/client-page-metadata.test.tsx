import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useClientPageMetadata } from "./client-page-metadata";

afterEach(() => vi.unstubAllEnvs());

it("updates the static shell without duplicate tags and restores it on unmount", () => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com");
  document.title = "Shell";
  document.head.insertAdjacentHTML(
    "beforeend",
    '<meta name="description" content="Shell description"><meta name="robots" content="index, follow">',
  );
  const { rerender, unmount } = renderHook(
    ({ index }) =>
      useClientPageMetadata({
        title: "Game",
        description: "Original description",
        path: "/en/games/12",
        index,
      }),
    { initialProps: { index: true } },
  );
  expect(document.title).toBe("Game · BoardgameTaste");
  expect(
    document.querySelector('link[rel="canonical"]')?.getAttribute("href"),
  ).toBe("https://example.com/en/games/12");
  expect(document.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  rerender({ index: false });
  expect(
    document.querySelector('meta[name="robots"]')?.getAttribute("content"),
  ).toBe("noindex, nofollow");
  expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
  unmount();
  expect(document.title).toBe("Shell");
  expect(document.querySelector('link[rel="canonical"]')).toBeNull();
  expect(
    document.querySelector('meta[name="description"]')?.getAttribute("content"),
  ).toBe("Shell description");
  document.querySelector('meta[name="description"]')?.remove();
  document.querySelector('meta[name="robots"]')?.remove();
});
