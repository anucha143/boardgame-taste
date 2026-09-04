import type { DemoProfile, ProfilePlayStyle } from "@/modules/demo/types";

export const PROFILE_PLAY_STYLES = [
  "casual",
  "competitive",
  "cooperative",
  "strategic",
  "social",
  "solo",
  "thematic",
  "party",
] as const satisfies readonly ProfilePlayStyle[];

export function normalizeProfilePlayStyles(
  profile: Pick<DemoProfile, "playStyle" | "playStyles">,
): ProfilePlayStyle[] {
  if (profile.playStyles) return [...new Set(profile.playStyles)].slice(0, 3);
  if (
    profile.playStyle === "casual" ||
    profile.playStyle === "competitive" ||
    profile.playStyle === "cooperative"
  ) {
    return [profile.playStyle];
  }
  return [];
}

export function legacyPlayStyleFor(
  playStyles: readonly ProfilePlayStyle[],
): DemoProfile["playStyle"] {
  if (playStyles.length === 0) return "unspecified";
  if (
    playStyles.length === 1 &&
    (playStyles[0] === "casual" ||
      playStyles[0] === "competitive" ||
      playStyles[0] === "cooperative")
  ) {
    return playStyles[0];
  }
  return "mixed";
}
