import { describe, expect, it } from "vitest";

import {
  BggAcceptedPendingError,
  BggHttpError,
  BggRateLimitedError,
  BggTimeoutError,
  getCatalogErrorTelemetry,
} from "./errors";

describe("getCatalogErrorTelemetry", () => {
  it.each([
    [new BggAcceptedPendingError(), "BGG_ACCEPTED_PENDING", 202],
    [new BggRateLimitedError(), "BGG_RATE_LIMITED", 429],
    [new BggHttpError(503), "BGG_HTTP_ERROR", 503],
  ] as const)(
    "maps safe upstream status information",
    (error, code, status) => {
      expect(getCatalogErrorTelemetry(error)).toEqual({
        code,
        retryable: true,
        upstreamStatus: status,
      });
    },
  );

  it("does not copy error messages or causes into telemetry", () => {
    const telemetry = getCatalogErrorTelemetry(
      new BggTimeoutError(5_000, new Error("private upstream detail")),
    );

    expect(telemetry).toEqual({
      code: "BGG_TIMEOUT",
      retryable: true,
    });
    expect(JSON.stringify(telemetry)).not.toContain("private upstream detail");
  });
});
