import { afterEach, expect, it, vi } from "vitest";
import {
  catalogCacheKey,
  readCatalogCache,
  writeCatalogCache,
} from "./catalog-response-cache";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it("isolates projects and queries, bypassing credentials and cursors", async () => {
  const request = new Request(
    "https://example.com/api/catalog/discover?q=Azul",
  );
  const key = await catalogCacheKey(request, {}, "project1");
  expect(key?.url).not.toContain("Azul");
  expect(key?.url).not.toBe(
    (await catalogCacheKey(request, {}, "project2"))?.url,
  );
  expect(
    await catalogCacheKey(request, { cursor: "signed" }, "project1"),
  ).toBeNull();
  expect(
    await catalogCacheKey(
      new Request(request, { headers: { authorization: "Bearer token" } }),
      {},
      "project1",
    ),
  ).toBeNull();
});
it("expires entries and removes request identifiers", async () => {
  let stored: Response | undefined;
  vi.stubGlobal("caches", {
    open: async () => ({
      match: async () => stored?.clone(),
      put: async (_: Request, response: Response) => {
        stored = response;
      },
    }),
  });
  const clock = vi.spyOn(Date, "now").mockReturnValue(1000);
  const key = new Request("https://example.com/key");
  await writeCatalogCache(key, { items: [], requestId: "visitor" });
  expect(await readCatalogCache(key)).toEqual({ items: [] });
  clock.mockReturnValue(61_001);
  expect(await readCatalogCache(key)).toBeNull();
});
it("falls back when edge storage fails", async () => {
  vi.stubGlobal("caches", {
    open: async () => {
      throw new Error("unavailable");
    },
  });
  const key = new Request("https://example.com/key");
  await expect(writeCatalogCache(key, {})).resolves.toBeUndefined();
  expect(await readCatalogCache(key)).toBeNull();
});
