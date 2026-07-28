// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { BggProductionAdapter } from "./bgg-production-adapter.server";

const searchXml = `<?xml version="1.0"?><items><item type="boardgame" id="230802"><name type="primary" value="Azul"/><yearpublished value="2017"/></item></items>`;
const thingBatchXml = `<?xml version="1.0"?><items>
  <item type="boardgame" id="230802"><name type="primary" value="Azul"/><yearpublished value="2017"/></item>
  <item type="boardgame" id="266192"><name type="primary" value="Wingspan"/><yearpublished value="2019"/></item>
</items>`;

describe("BggProductionAdapter", () => {
  it("keeps the token in the Authorization header and retries 202 with a bound", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 202 }))
      .mockResolvedValueOnce(
        new Response(searchXml, {
          status: 200,
          headers: { "content-type": "application/xml" },
        }),
      );
    const sleep = vi.fn().mockResolvedValue(undefined);
    const adapter = new BggProductionAdapter({
      applicationToken: "server-secret-token",
      fetchImpl,
      sleep,
      random: () => 0,
      maxAttempts: 2,
    });

    const result = await adapter.search({ query: "Azul", exact: false });
    expect(result.games[0]?.primaryName).toBe("Azul");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[0] as [URL, RequestInit];
    expect(url.toString()).not.toContain("server-secret-token");
    expect(new Headers(init.headers).get("authorization")).toBe(
      "Bearer server-secret-token",
    );
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it("coalesces concurrent identical requests", async () => {
    let resolveResponse: ((value: Response) => void) | undefined;
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveResponse = resolve;
        }),
    );
    const adapter = new BggProductionAdapter({
      applicationToken: "secret",
      fetchImpl,
      maxAttempts: 1,
    });
    const first = adapter.search({ query: "Azul", exact: false });
    const second = adapter.search({ query: "Azul", exact: false });
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(1));
    resolveResponse?.(new Response(searchXml, { status: 200 }));
    await expect(Promise.all([first, second])).resolves.toHaveLength(2);
  });

  it("loads up to twenty game details in one BGG thing request", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(thingBatchXml, {
        status: 200,
        headers: { "content-type": "application/xml" },
      }),
    );
    const adapter = new BggProductionAdapter({
      applicationToken: "secret",
      fetchImpl,
      maxAttempts: 1,
    });

    const games = await adapter.getGames([
      { bggId: 230802 },
      { bggId: 266192 },
    ]);
    expect(games.map((game) => game.primaryName)).toEqual(["Azul", "Wingspan"]);
    const [url] = fetchImpl.mock.calls[0] as [URL, RequestInit];
    expect(url.searchParams.get("id")).toBe("230802,266192");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("bounds concurrent requests across different cache keys", async () => {
    const resolvers: Array<(value: Response) => void> = [];
    const fetchImpl = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const adapter = new BggProductionAdapter({
      applicationToken: "secret",
      fetchImpl,
      maxAttempts: 1,
      maxConcurrentRequests: 1,
    });

    const first = adapter.search({ query: "Azul", exact: false });
    const second = adapter.search({ query: "Cascadia", exact: false });
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(1));
    resolvers[0]?.(new Response(searchXml, { status: 200 }));
    await vi.waitFor(() => expect(fetchImpl).toHaveBeenCalledTimes(2));
    resolvers[1]?.(new Response(searchXml, { status: 200 }));

    await expect(Promise.all([first, second])).resolves.toHaveLength(2);
  });

  it.each([429, 503])(
    "retries a retryable HTTP %s response",
    async (status) => {
      const fetchImpl = vi
        .fn()
        .mockResolvedValueOnce(new Response("", { status }))
        .mockResolvedValueOnce(new Response(searchXml, { status: 200 }));
      const adapter = new BggProductionAdapter({
        applicationToken: "secret",
        fetchImpl,
        sleep: vi.fn().mockResolvedValue(undefined),
        maxAttempts: 2,
      });

      await expect(
        adapter.search({ query: "Azul", exact: false }),
      ).resolves.toMatchObject({ games: [{ primaryName: "Azul" }] });
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    },
  );

  it("does not retry an authorization failure", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(new Response("", { status: 401 }));
    const adapter = new BggProductionAdapter({
      applicationToken: "secret",
      fetchImpl,
      sleep: vi.fn().mockResolvedValue(undefined),
      maxAttempts: 3,
    });

    await expect(
      adapter.search({ query: "Azul", exact: false }),
    ).rejects.toMatchObject({ code: "BGG_HTTP_ERROR", status: 401 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("turns a stalled upstream request into a bounded timeout", async () => {
    const adapter = new BggProductionAdapter({
      applicationToken: "secret",
      fetchImpl: vi.fn(() => new Promise<Response>(() => undefined)),
      timeoutMs: 1,
      maxAttempts: 1,
    });

    await expect(
      adapter.search({ query: "Azul", exact: false }),
    ).rejects.toMatchObject({ code: "BGG_TIMEOUT" });
  });
});
