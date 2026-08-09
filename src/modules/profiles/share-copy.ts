import type { PublicProfileProjection } from "./privacy";

export function buildProfileShareDescription(profile: PublicProfileProjection) {
  const favoriteGames = profile.games
    .slice(0, 3)
    .map((game) => game.title)
    .join(", ");
  const taste = favoriteGames
    ? `Favorite games include ${favoriteGames}.`
    : "See favorite styles and play preferences.";
  const invitation = profile.openToInvites ? " Open to game invitations." : "";

  return `Explore ${profile.displayName}’s board game taste on BoardgameTaste. ${taste}${invitation}`;
}
