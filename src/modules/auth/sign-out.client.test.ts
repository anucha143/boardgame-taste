import { describe, expect, it, vi } from "vitest";

import { signOutToLocalizedLanding } from "@/modules/auth/sign-out.client";

describe("signOutToLocalizedLanding", () => {
  it("navigates to the localized landing page after sign-out", async () => {
    const signOut = vi.fn().mockResolvedValue(undefined);
    const navigate = vi.fn();

    await signOutToLocalizedLanding({ locale: "en", navigate, signOut });

    expect(signOut).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith("/en/");
  });

  it("still leaves a protected route when remote sign-out fails", async () => {
    const signOut = vi.fn().mockRejectedValue(new Error("network failed"));
    const navigate = vi.fn();

    await expect(
      signOutToLocalizedLanding({ locale: "en", navigate, signOut }),
    ).resolves.toBeUndefined();
    expect(navigate).toHaveBeenCalledWith("/en/");
  });
});
