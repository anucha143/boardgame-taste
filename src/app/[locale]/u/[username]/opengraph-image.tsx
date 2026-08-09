import { ImageResponse } from "next/og";

import { loadPublicProfile } from "@/modules/profiles/public-profile.server";
import { buildProfileShareDescription } from "@/modules/profiles/share-copy";

export const alt = "BoardgameTaste board game taste profile";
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
  const description = projection
    ? buildProfileShareDescription(projection)
    : "Explore this board game taste profile on BoardgameTaste.";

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
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 32 32"
              width="40"
              height="40"
              fill="none"
            >
              <circle cx="16" cy="7" r="4" fill="currentColor" />
              <path
                d="M10.5 13.2c1.5-1.4 3.3-2.2 5.5-2.2s4 .8 5.5 2.2l3.7 3.7c.8.8.8 2 0 2.8-.7.7-1.9.8-2.7.1l-2-1.7V25a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-6.9l-2 1.7c-.8.7-2 .6-2.7-.1a2 2 0 0 1 0-2.8l3.7-3.7Z"
                fill="currentColor"
              />
            </svg>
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
          MY BOARD GAME TASTE
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 76,
            lineHeight: 1.02,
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
          {description}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "flex",
            color: "#116f5c",
            fontSize: 18,
            fontWeight: 900,
          }}
        >
          FAVORITES ON MY SHELF
        </div>
        <div style={{ display: "flex", gap: 14 }}>
          {(profile.games.length > 0
            ? profile.games.slice(0, 3).map((game) => game.title)
            : ["Favorite games coming soon"]
          ).map((title) => (
            <div
              key={title}
              style={{
                borderRadius: 16,
                padding: "12px 18px",
                background: "#fffefa",
                border: "1px solid #dcded7",
                fontSize: 21,
                fontWeight: 700,
              }}
            >
              {title}
            </div>
          ))}
        </div>
      </div>
    </div>,
    size,
  );
}
