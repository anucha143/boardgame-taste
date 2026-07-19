export type CatalogErrorCode =
  | "CATALOG_INPUT_INVALID"
  | "BGG_CONFIGURATION_INVALID"
  | "BGG_FIXTURE_NOT_FOUND"
  | "BGG_GAME_NOT_FOUND"
  | "BGG_TIMEOUT"
  | "BGG_NETWORK_ERROR"
  | "BGG_ACCEPTED_PENDING"
  | "BGG_RATE_LIMITED"
  | "BGG_HTTP_ERROR"
  | "BGG_RESPONSE_TOO_LARGE"
  | "BGG_XML_UNSAFE"
  | "BGG_XML_MALFORMED"
  | "BGG_RESPONSE_INVALID";

interface CatalogErrorOptions {
  cause?: unknown;
  retryable?: boolean;
}

export class CatalogError extends Error {
  readonly code: CatalogErrorCode;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(
    code: CatalogErrorCode,
    message: string,
    options: CatalogErrorOptions = {},
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.retryable = options.retryable ?? false;
    this.cause = options.cause;
  }
}

export class CatalogInputError extends CatalogError {
  constructor(cause?: unknown) {
    super("CATALOG_INPUT_INVALID", "Catalog input is invalid.", { cause });
  }
}

export class BggConfigurationError extends CatalogError {
  constructor(message: string, cause?: unknown) {
    super("BGG_CONFIGURATION_INVALID", message, { cause });
  }
}

export class BggFixtureNotFoundError extends CatalogError {
  constructor(fixtureKind: "search" | "thing" | "hot") {
    super(
      "BGG_FIXTURE_NOT_FOUND",
      `No ${fixtureKind} fixture is configured for this request.`,
    );
  }
}

export class BggGameNotFoundError extends CatalogError {
  constructor() {
    super("BGG_GAME_NOT_FOUND", "BGG did not return the requested game.");
  }
}

export class BggTimeoutError extends CatalogError {
  constructor(timeoutMs: number, cause?: unknown) {
    super("BGG_TIMEOUT", `BGG request timed out after ${timeoutMs} ms.`, {
      cause,
      retryable: true,
    });
  }
}

export class BggNetworkError extends CatalogError {
  constructor(cause?: unknown) {
    super(
      "BGG_NETWORK_ERROR",
      "BGG request failed before receiving a response.",
      {
        cause,
        retryable: true,
      },
    );
  }
}

export class BggAcceptedPendingError extends CatalogError {
  constructor() {
    super(
      "BGG_ACCEPTED_PENDING",
      "BGG accepted the request but the result is not ready.",
      { retryable: true },
    );
  }
}

export class BggRateLimitedError extends CatalogError {
  readonly status = 429;

  constructor() {
    super("BGG_RATE_LIMITED", "BGG rate-limited the request.", {
      retryable: true,
    });
  }
}

export class BggHttpError extends CatalogError {
  readonly status: number;

  constructor(status: number, retryable = status >= 500) {
    super("BGG_HTTP_ERROR", `BGG returned HTTP ${status}.`, { retryable });
    this.status = status;
  }
}

export class BggResponseTooLargeError extends CatalogError {
  readonly maxBytes: number;

  constructor(maxBytes: number) {
    super(
      "BGG_RESPONSE_TOO_LARGE",
      `BGG response exceeded the ${maxBytes} byte safety limit.`,
    );
    this.maxBytes = maxBytes;
  }
}

export class BggUnsafeXmlError extends CatalogError {
  constructor() {
    super(
      "BGG_XML_UNSAFE",
      "BGG XML contains a forbidden document type or entity declaration.",
    );
  }
}

export class BggMalformedXmlError extends CatalogError {
  constructor(cause?: unknown) {
    super("BGG_XML_MALFORMED", "BGG returned malformed XML.", { cause });
  }
}

export class BggInvalidResponseError extends CatalogError {
  constructor(cause?: unknown) {
    super(
      "BGG_RESPONSE_INVALID",
      "BGG XML does not match the expected catalog response.",
      { cause },
    );
  }
}

export function getCatalogErrorTelemetry(error: unknown): {
  code: CatalogErrorCode | "CATALOG_UNAVAILABLE";
  retryable: boolean;
  upstreamStatus?: number;
} {
  if (!(error instanceof CatalogError)) {
    return { code: "CATALOG_UNAVAILABLE", retryable: false };
  }

  const upstreamStatus =
    error instanceof BggAcceptedPendingError
      ? 202
      : error instanceof BggRateLimitedError || error instanceof BggHttpError
        ? error.status
        : undefined;

  return {
    code: error.code,
    retryable: error.retryable,
    ...(upstreamStatus === undefined ? {} : { upstreamStatus }),
  };
}
