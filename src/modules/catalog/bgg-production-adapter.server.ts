import {
  CatalogGameRequestSchema,
  CatalogHotRequestSchema,
  CatalogSearchRequestSchema,
  type CatalogGameDetail,
  type CatalogGameRequest,
  type CatalogHotRequest,
  type CatalogHotResult,
  type CatalogSearchRequest,
  type CatalogSearchResult,
} from "./dto";
import {
  BggAcceptedPendingError,
  BggConfigurationError,
  BggGameNotFoundError,
  BggHttpError,
  BggNetworkError,
  BggRateLimitedError,
  BggResponseTooLargeError,
  BggTimeoutError,
  CatalogError,
} from "./errors";
import { parseCatalogInput } from "./input-validation";
import type { CatalogSourcePort } from "./ports";
import { assertServerOnly } from "./server-only-guard";
import { SingleFlight } from "./single-flight";
import { BggXmlMapper } from "./bgg-xml-mapper";

assertServerOnly("BggProductionAdapter");

const DEFAULT_BASE_URL = "https://boardgamegeek.com/xmlapi2/";
const RETRYABLE_HTTP_STATUSES = new Set([500, 502, 503, 504]);

type FetchImplementation = (
  input: string | URL | Request,
  init?: RequestInit,
) => Promise<Response>;

export interface BggProductionAdapterOptions {
  applicationToken: string;
  baseUrl?: string;
  timeoutMs?: number;
  maxAttempts?: number;
  baseRetryDelayMs?: number;
  maxRetryDelayMs?: number;
  maxResponseBytes?: number;
  maxConcurrentRequests?: number;
  fetchImpl?: FetchImplementation;
  sleep?: (delayMs: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
  singleFlight?: SingleFlight;
  xmlMapper?: BggXmlMapper;
}

export class BggProductionAdapter implements CatalogSourcePort {
  private readonly authorizationHeader: string;
  private readonly baseUrl: URL;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly baseRetryDelayMs: number;
  private readonly maxRetryDelayMs: number;
  private readonly maxResponseBytes: number;
  private readonly requestGate: ConcurrencyGate;
  private readonly fetchImpl: FetchImplementation;
  private readonly sleep: (delayMs: number) => Promise<void>;
  private readonly random: () => number;
  private readonly now: () => number;
  private readonly singleFlight: SingleFlight;
  private readonly xmlMapper: BggXmlMapper;

  constructor(options: BggProductionAdapterOptions) {
    assertServerOnly("BggProductionAdapter");

    const token = options.applicationToken?.trim();
    if (!token) {
      throw new BggConfigurationError("BGG application token is required.");
    }

    this.authorizationHeader = `Bearer ${token}`;
    this.baseUrl = parseBaseUrl(options.baseUrl ?? DEFAULT_BASE_URL);
    this.timeoutMs = boundedInteger(
      "timeoutMs",
      options.timeoutMs,
      5_000,
      1,
      60_000,
    );
    this.maxAttempts = boundedInteger(
      "maxAttempts",
      options.maxAttempts,
      3,
      1,
      5,
    );
    this.baseRetryDelayMs = boundedInteger(
      "baseRetryDelayMs",
      options.baseRetryDelayMs,
      250,
      1,
      60_000,
    );
    this.maxRetryDelayMs = boundedInteger(
      "maxRetryDelayMs",
      options.maxRetryDelayMs,
      5_000,
      1,
      120_000,
    );
    if (this.maxRetryDelayMs < this.baseRetryDelayMs) {
      throw new BggConfigurationError(
        "maxRetryDelayMs must be greater than or equal to baseRetryDelayMs.",
      );
    }

    this.fetchImpl = options.fetchImpl ?? fetch;
    this.sleep = options.sleep ?? defaultSleep;
    this.random = options.random ?? Math.random;
    this.now = options.now ?? Date.now;
    this.singleFlight = options.singleFlight ?? new SingleFlight();

    const configuredMaxBytes = boundedInteger(
      "maxResponseBytes",
      options.maxResponseBytes,
      1_000_000,
      1,
      20_000_000,
    );
    if (
      options.xmlMapper &&
      options.maxResponseBytes !== undefined &&
      options.xmlMapper.maxResponseBytes !== configuredMaxBytes
    ) {
      throw new BggConfigurationError(
        "xmlMapper and maxResponseBytes must use the same response-size limit.",
      );
    }
    this.xmlMapper =
      options.xmlMapper ??
      new BggXmlMapper({ maxResponseBytes: configuredMaxBytes });
    this.maxResponseBytes = this.xmlMapper.maxResponseBytes;
    this.requestGate = new ConcurrencyGate(
      boundedInteger(
        "maxConcurrentRequests",
        options.maxConcurrentRequests,
        4,
        1,
        20,
      ),
    );
  }

  async search(request: CatalogSearchRequest): Promise<CatalogSearchResult> {
    const input = parseCatalogInput(() =>
      CatalogSearchRequestSchema.parse(request),
    );
    const xml = await this.requestXml("search", {
      query: input.query,
      type: "boardgame,boardgameexpansion",
      ...(input.exact ? { exact: "1" } : {}),
    });
    return this.xmlMapper.parseSearch(xml);
  }

  async getGame(request: CatalogGameRequest): Promise<CatalogGameDetail> {
    const input = parseCatalogInput(() =>
      CatalogGameRequestSchema.parse(request),
    );
    const game = (await this.getGames([input]))[0];
    if (!game) {
      throw new BggGameNotFoundError();
    }
    return game;
  }

  async getGames(requests: CatalogGameRequest[]): Promise<CatalogGameDetail[]> {
    const inputs = parseCatalogInput(() => {
      if (
        !Array.isArray(requests) ||
        requests.length < 1 ||
        requests.length > 20
      ) {
        throw new BggConfigurationError(
          "BGG detail batches must contain between 1 and 20 games.",
        );
      }
      return requests.map((request) => CatalogGameRequestSchema.parse(request));
    });
    const ids = [...new Set(inputs.map((input) => input.bggId))];
    const xml = await this.requestXml("thing", {
      id: ids.join(","),
      stats: "1",
    });
    return this.xmlMapper.parseThings(xml);
  }

  async hot(
    request: CatalogHotRequest = { type: "boardgame" },
  ): Promise<CatalogHotResult> {
    const input = parseCatalogInput(() =>
      CatalogHotRequestSchema.parse(request),
    );
    const xml = await this.requestXml("hot", { type: input.type });
    return this.xmlMapper.parseHot(xml);
  }

  private requestXml(
    endpoint: "search" | "thing" | "hot",
    parameters: Readonly<Record<string, string>>,
  ): Promise<string> {
    const url = new URL(endpoint, this.baseUrl);
    for (const [key, value] of Object.entries(parameters)) {
      url.searchParams.set(key, value);
    }

    // The key contains no authorization material. It lives only for the
    // duration of an in-flight request in this Node.js process.
    return this.singleFlight.run(url.toString(), () =>
      this.requestGate.run(() => this.fetchWithRetry(url)),
    );
  }

  private async fetchWithRetry(url: URL): Promise<string> {
    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      let response: Response;
      try {
        response = await this.fetchOnce(url);
      } catch (error) {
        const catalogError =
          error instanceof CatalogError ? error : new BggNetworkError(error);
        if (!catalogError.retryable || attempt === this.maxAttempts) {
          throw catalogError;
        }
        await this.waitBeforeRetry(attempt);
        continue;
      }

      if (response.status === 202) {
        await discardResponse(response);
        if (attempt === this.maxAttempts) {
          throw new BggAcceptedPendingError();
        }
        await this.waitBeforeRetry(
          attempt,
          response.headers.get("retry-after"),
        );
        continue;
      }

      if (response.status === 429) {
        await discardResponse(response);
        if (attempt === this.maxAttempts) {
          throw new BggRateLimitedError();
        }
        await this.waitBeforeRetry(
          attempt,
          response.headers.get("retry-after"),
        );
        continue;
      }

      if (RETRYABLE_HTTP_STATUSES.has(response.status)) {
        await discardResponse(response);
        if (attempt === this.maxAttempts) {
          throw new BggHttpError(response.status, true);
        }
        await this.waitBeforeRetry(
          attempt,
          response.headers.get("retry-after"),
        );
        continue;
      }

      if (!response.ok) {
        await discardResponse(response);
        throw new BggHttpError(response.status, false);
      }

      return readResponseText(response, this.maxResponseBytes);
    }

    throw new BggNetworkError();
  }

  private async fetchOnce(url: URL): Promise<Response> {
    const controller = new AbortController();
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    const timeout = new Promise<never>((_, reject) => {
      timeoutHandle = setTimeout(() => {
        controller.abort();
        reject(new BggTimeoutError(this.timeoutMs));
      }, this.timeoutMs);
    });

    const request = this.fetchImpl(url, {
      method: "GET",
      headers: {
        accept: "application/xml, text/xml;q=0.9",
        authorization: this.authorizationHeader,
      },
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    }).catch((error: unknown) => {
      if (controller.signal.aborted) {
        throw new BggTimeoutError(this.timeoutMs, error);
      }
      throw new BggNetworkError(error);
    });

    try {
      return await Promise.race([request, timeout]);
    } finally {
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle);
      }
    }
  }

  private async waitBeforeRetry(
    attempt: number,
    retryAfterHeader: string | null = null,
  ): Promise<void> {
    const retryAfterMs = parseRetryAfter(retryAfterHeader, this.now());
    const exponentialMs = Math.min(
      this.maxRetryDelayMs,
      this.baseRetryDelayMs * 2 ** (attempt - 1),
    );
    const jitterMs = Math.floor(
      exponentialMs * 0.25 * normalizedRandom(this.random()),
    );
    const delayMs = Math.max(
      1,
      Math.min(this.maxRetryDelayMs, retryAfterMs ?? exponentialMs + jitterMs),
    );
    await this.sleep(delayMs);
  }
}

class ConcurrencyGate {
  private active = 0;
  private readonly waiters: Array<() => void> = [];

  constructor(private readonly limit: number) {}

  async run<T>(operation: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) {
      await new Promise<void>((resolve) => this.waiters.push(resolve));
    }
    this.active += 1;
    try {
      return await operation();
    } finally {
      this.active -= 1;
      this.waiters.shift()?.();
    }
  }
}

function parseBaseUrl(value: string): URL {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      throw new BggConfigurationError("BGG base URL must use HTTPS.");
    }
    if (!url.pathname.endsWith("/")) {
      url.pathname += "/";
    }
    url.search = "";
    url.hash = "";
    return url;
  } catch (error) {
    if (error instanceof BggConfigurationError) {
      throw error;
    }
    throw new BggConfigurationError("BGG base URL is invalid.", error);
  }
}

function boundedInteger(
  name: string,
  value: number | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const resolved = value ?? fallback;
  if (
    !Number.isSafeInteger(resolved) ||
    resolved < minimum ||
    resolved > maximum
  ) {
    throw new BggConfigurationError(
      `${name} must be an integer between ${minimum} and ${maximum}.`,
    );
  }
  return resolved;
}

function normalizedRandom(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

function parseRetryAfter(value: string | null, nowMs: number): number | null {
  if (!value) {
    return null;
  }

  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.ceil(seconds * 1_000);
  }

  const dateMs = Date.parse(value);
  if (Number.isNaN(dateMs)) {
    return null;
  }
  return Math.max(0, dateMs - nowMs);
}

async function readResponseText(
  response: Response,
  maxResponseBytes: number,
): Promise<string> {
  const contentLength = response.headers.get("content-length");
  if (contentLength !== null) {
    const declaredBytes = Number(contentLength);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxResponseBytes) {
      await discardResponse(response);
      throw new BggResponseTooLargeError(maxResponseBytes);
    }
  }

  if (!response.body) {
    const body = await response.text();
    const byteLength = new TextEncoder().encode(body).byteLength;
    if (byteLength > maxResponseBytes) {
      throw new BggResponseTooLargeError(maxResponseBytes);
    }
    return body;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let body = "";

  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) {
        break;
      }
      bytesRead += chunk.value.byteLength;
      if (bytesRead > maxResponseBytes) {
        await reader.cancel();
        throw new BggResponseTooLargeError(maxResponseBytes);
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    return body;
  } finally {
    reader.releaseLock();
  }
}

async function discardResponse(response: Response): Promise<void> {
  if (!response.body) {
    return;
  }
  try {
    await response.body.cancel();
  } catch {
    // The response is already consumed or locked; there is nothing else to do.
  }
}

function defaultSleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}
