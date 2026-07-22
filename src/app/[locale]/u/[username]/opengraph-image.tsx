import { ImageResponse } from "next/og";

import { loadPublicProfile } from "@/modules/profiles/public-profile.server";

export const alt = "BoardgameTaste player profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { username } = await params;
  const projection = await loadPublicProfile(username);
  const profile = projection ?? {
    displayName: "Player profile",
    username,
    bio: "BoardgameTaste",
    games: [],
  };

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#f7f5ef",
        color: "#17231e",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontSize: 34,
            fontWeight: 800,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              background: "#17231e",
              color: "#f7f5ef",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
            }}
          >
            M
          </div>
          BoardgameTaste
        </div>
        <div
          style={{
            borderRadius: 999,
            padding: "12px 22px",
            background: "#dceee8",
            color: "#0b493d",
            fontSize: 22,
            fontWeight: 700,
          }}
        >
          Player profile
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 76,
            lineHeight: 1.02,
            letterSpacing: -4,
            fontWeight: 900,
          }}
        >
          {profile.displayName}
        </div>
        <div style={{ marginTop: 14, fontSize: 28, color: "#5f6c65" }}>
          @{profile.username}
        </div>
        <div
          style={{
            marginTop: 28,
            maxWidth: 900,
            fontSize: 28,
            lineHeight: 1.45,
            color: "#5f6c65",
          }}
        >
          {profile.bio}
        </div>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {profile.games.slice(0, 4).map((game) => (
          <div
            key={game.bggId}
            style={{
              borderRadius: 16,
              padding: "12px 18px",
              background: "#fffefa",
              border: "1px solid #dcded7",
              fontSize: 21,
              fontWeight: 700,
            }}
          >
            {game.title}
          </div>
        ))}
      </div>
    </div>,
    size,
  );
}
