import { afterEach, expect, it, vi } from "vitest";
import { catalogCoverResponse } from "./cover-image";
afterEach(() => vi.unstubAllGlobals());
it("rejects unknown origins without issuing a fetch", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  for (const url of [
    "http://127.0.0.1/a",
    "https://cf.geekdo-images.com.evil.test/a",
    "https://user@cf.geekdo-images.com/a",
    "https://cf.geekdo-images.com:444/a",
  ])
    expect((await catalogCoverResponse(url)).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});
it("returns only bounded raster images and refuses redirects", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { "content-type": "image/png" },
      }),
    );
  vi.stubGlobal("fetch", fetch);
  const response = await catalogCoverResponse(
    "https://cf.geekdo-images.com/cover.png",
  );
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(fetch.mock.calls[0][1].redirect).toBe("error");
  fetch.mockResolvedValueOnce(
    new Response("<svg/>", { headers: { "content-type": "image/svg+xml" } }),
  );
  expect(
    (await catalogCoverResponse("https://cf.geekdo-images.com/a")).status,
  ).toBe(502);
  fetch.mockResolvedValueOnce(
    new Response(new Uint8Array(2 * 1024 * 1024 + 1), {
      headers: { "content-type": "image/jpeg" },
    }),
  );
  expect(
    (await catalogCoverResponse("https://cf.geekdo-images.com/b")).status,
  ).toBe(413);
});
