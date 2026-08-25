// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  issueOAuthConsentTicket,
  verifyOAuthConsentTicket,
} from "./oauth-consent.server";

describe("OAuth consent tickets", () => {
  it("verifies the provider and current legal document versions", () => {
    const issuedAt = Date.parse("2026-08-14T00:00:00Z");
    const ticket = issueOAuthConsentTicket("google", issuedAt);

    expect(
      verifyOAuthConsentTicket(ticket, "google", issuedAt + 1_000),
    ).toMatchObject({
      provider: "google",
      termsVersion: "2026-07-30",
      privacyVersion: "2026-07-30",
    });
    expect(verifyOAuthConsentTicket(ticket, "facebook", issuedAt)).toBeNull();
  });

  it("rejects tampering and expired consent", () => {
    const issuedAt = Date.parse("2026-08-14T00:00:00Z");
    const ticket = issueOAuthConsentTicket("google", issuedAt);

    expect(
      verifyOAuthConsentTicket(`${ticket}x`, "google", issuedAt),
    ).toBeNull();
    expect(
      verifyOAuthConsentTicket(ticket, "google", issuedAt + 16 * 60 * 1_000),
    ).toBeNull();
  });
});
