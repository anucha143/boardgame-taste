import { describe, expect, it } from "vitest";

import { CreateReportSchema, createReportReference } from "./report";

describe("moderation reports", () => {
  it("accepts a bounded plain-text report", () => {
    expect(
      CreateReportSchema.parse({
        username: "anya-plays",
        reason: "spam",
        details: "Repeated promotional links",
      }),
    ).toMatchObject({ username: "anya-plays", reason: "spam" });
  });

  it("rejects unknown fields and oversized details", () => {
    expect(() =>
      CreateReportSchema.parse({
        username: "anya-plays",
        reason: "other",
        details: "x".repeat(2001),
        unsafe: "extra",
      }),
    ).toThrow();
  });

  it("creates a non-PII reference", () => {
    expect(
      createReportReference(new Date("2026-07-13T00:00:00Z"), () => 0.5),
    ).toMatch(/^MM-20260713-[A-Z0-9]{5}$/);
  });
});
