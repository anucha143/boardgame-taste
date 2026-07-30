export interface AuthenticatorAssurance {
  data: {
    currentLevel: string | null;
    nextLevel: string | null;
  } | null;
  error: unknown;
}

interface FreshMfaAuthClient {
  getSession(): Promise<{
    data: { session: { access_token: string } | null };
    error: unknown;
  }>;
  mfa: {
    getAuthenticatorAssuranceLevel(
      jwt?: string,
    ): Promise<AuthenticatorAssurance>;
  };
}

/**
 * Passing the JWT makes Auth fetch the user and their current verified factors.
 * The no-argument SDK path can use factors cached in an older session.
 */
export async function getFreshAuthenticatorAssurance(
  auth: FreshMfaAuthClient,
): Promise<AuthenticatorAssurance> {
  const session = await auth.getSession();
  const accessToken = session.data.session?.access_token;
  if (session.error || !accessToken) {
    return {
      data: null,
      error:
        session.error ?? new Error("Authenticated session is unavailable."),
    };
  }
  return auth.mfa.getAuthenticatorAssuranceLevel(accessToken);
}

/**
 * Fail closed when assurance cannot be established. An authenticated session
 * with an enrolled factor must not reach member data until it reaches AAL2.
 */
export function requiresMfa(assurance: AuthenticatorAssurance) {
  if (assurance.error || !assurance.data) return true;
  const { currentLevel, nextLevel } = assurance.data;
  return !(
    (currentLevel === "aal1" && nextLevel === "aal1") ||
    (currentLevel === "aal2" && nextLevel === "aal2")
  );
}
