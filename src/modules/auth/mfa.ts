export interface AuthenticatorAssurance {
  data: {
    currentLevel: string | null;
    nextLevel: string | null;
  } | null;
  error: unknown;
}

/**
 * Fail closed when assurance cannot be established. An authenticated session
 * with an enrolled factor must not reach member data until it reaches AAL2.
 */
export function requiresMfa(assurance: AuthenticatorAssurance) {
  return (
    Boolean(assurance.error) ||
    !assurance.data ||
    (assurance.data.currentLevel === "aal1" &&
      assurance.data.nextLevel === "aal2")
  );
}
