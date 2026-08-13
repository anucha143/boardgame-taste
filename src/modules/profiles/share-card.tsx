import type { PublicProfileProjection } from "./privacy";
import { formatPlayerRange } from "@/lib/utils";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? "")
    .join("");
}

function compactText(value: string, maxLength: number) {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > maxLength
    ? `${normalized.slice(0, maxLength - 1).trimEnd()}…`
    : normalized;
}

export interface ShareCardImages {
  avatar?: string;
  covers: Array<string | undefined>;
}

export function ProfileShareCard({
  profile,
  images,
  canonicalProfile,
}: {
  profile: PublicProfileProjection;
  images: ShareCardImages;
  canonicalProfile: string;
}) {
  const games = profile.games.slice(0, 3);
  const tasteTags = [
    ...profile.favoriteCategories,
    ...profile.favoriteMechanics,
  ].slice(0, 5);
  const highlights = [
    ...(profile.preferredPlayers
      ? [`${formatPlayerRange(profile.preferredPlayers)} players`]
      : []),
    ...(profile.preferredDuration
      ? [`${profile.preferredDuration[0]}–${profile.preferredDuration[1]} min`]
      : []),
    ...(profile.openToInvites ? ["Open to game invites"] : []),
  ];
  const stats = profile.publicStats;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        display: "flex",
        flexDirection: "column",
        background: "#fffefa",
        color: "#17231e",
        padding: 64,
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 34,
            fontWeight: 800,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#17231e",
              color: "#fffefa",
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
            display: "flex",
            padding: "11px 18px",
            borderRadius: 999,
            background: "#dcefe9",
            color: "#116f5c",
            fontSize: 19,
            fontWeight: 800,
          }}
        >
          MY BOARD GAME TASTE
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 54,
          gap: 30,
        }}
      >
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 48,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f8ddcf",
            border: "7px solid #f4f1e9",
            fontSize: 50,
            fontWeight: 900,
            color: "#a74a2c",
          }}
        >
          {images.avatar ? (
            // ImageResponse intentionally uses a plain img element.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={images.avatar}
              alt=""
              width={150}
              height={150}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            initials(profile.displayName)
          )}
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 60,
              fontWeight: 900,
              lineHeight: 1.04,
            }}
          >
            {compactText(profile.displayName, 27)}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 8,
              fontSize: 27,
              color: "#65736d",
              fontWeight: 700,
            }}
          >
            @{profile.username}
          </div>
          {highlights.length > 0 && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                marginTop: 20,
              }}
            >
              {highlights.map((highlight) => (
                <div
                  key={highlight}
                  style={{
                    display: "flex",
                    padding: "9px 14px",
                    borderRadius: 999,
                    background:
                      highlight === "Open to game invites"
                        ? "#116f5c"
                        : "#edf1ed",
                    color:
                      highlight === "Open to game invites"
                        ? "#fffefa"
                        : "#4d5d56",
                    fontSize: 18,
                    fontWeight: 800,
                  }}
                >
                  {highlight}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {profile.bio && (
        <div
          style={{
            display: "flex",
            marginTop: 30,
            maxWidth: 900,
            color: "#4d5d56",
            fontSize: 26,
            lineHeight: 1.42,
          }}
        >
          {compactText(profile.bio, 150)}
        </div>
      )}

      <div
        style={{
          display: "flex",
          marginTop: 46,
          fontSize: 21,
          fontWeight: 900,
          color: "#116f5c",
        }}
      >
        FAVORITES ON MY SHELF
      </div>

      <div style={{ display: "flex", gap: 22, marginTop: 18 }}>
        {games.length > 0 ? (
          games.map((game, index) => (
            <div
              key={game.bggId}
              style={{
                width: 296,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  width: 296,
                  height: 348,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  borderRadius: 26,
                  background: index % 2 === 0 ? "#315b49" : "#1d596b",
                  border: "5px solid #f4f1e9",
                  color: "#f4d6a0",
                  fontWeight: 900,
                  fontSize: 38,
                  textAlign: "center",
                  padding: images.covers[index] ? 0 : 18,
                }}
              >
                {images.covers[index] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={images.covers[index]}
                    alt=""
                    width={296}
                    height={348}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                    }}
                  />
                ) : (
                  initials(game.title)
                )}
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: 12,
                  fontSize: 21,
                  lineHeight: 1.25,
                  fontWeight: 800,
                }}
              >
                {compactText(game.title, 40)}
              </div>
            </div>
          ))
        ) : (
          <div
            style={{
              display: "flex",
              width: "100%",
              minHeight: 330,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 28,
              background: "#edf1ed",
              color: "#65736d",
              fontSize: 27,
              fontWeight: 700,
            }}
          >
            Favorite games coming soon.
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          marginTop: "auto",
          borderRadius: 30,
          background: "#edf5f1",
          padding: "26px 30px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 26,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                fontSize: 19,
                fontWeight: 900,
                color: "#116f5c",
              }}
            >
              MY FAVORITE STYLES
            </div>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 9,
                marginTop: 13,
              }}
            >
              {(tasteTags.length > 0
                ? tasteTags
                : ["Building my taste profile"]
              ).map((tag) => (
                <div
                  key={tag}
                  style={{
                    display: "flex",
                    padding: "9px 14px",
                    borderRadius: 999,
                    background: "#fffefa",
                    color: "#185c4d",
                    fontSize: 17,
                    fontWeight: 800,
                  }}
                >
                  {compactText(tag, 25)}
                </div>
              ))}
            </div>
          </div>

          {stats && (
            <div
              style={{
                minWidth: 260,
                display: "flex",
                gap: 26,
                padding: "18px 22px",
                borderRadius: 24,
                background: "#17231e",
                color: "#fffefa",
              }}
            >
              <ShareStat value={stats.totalSessions} label="PLAYS LOGGED" />
              <ShareStat value={stats.uniqueGames} label="GAMES PLAYED" />
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 22,
            paddingTop: 18,
            borderTop: "2px solid #d7e5de",
            color: "#65736d",
            fontSize: 18,
            fontWeight: 700,
          }}
        >
          {compactText(canonicalProfile.replace(/^https?:\/\//, ""), 78)}
        </div>
      </div>
    </div>
  );
}

function ShareStat({ value, label }: { value: number; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontSize: 34, fontWeight: 900 }}>
        {value}
      </div>
      <div
        style={{
          display: "flex",
          maxWidth: 90,
          fontSize: 13,
          lineHeight: 1.15,
          color: "#b8c5bf",
          fontWeight: 700,
        }}
      >
        {label}
      </div>
    </div>
  );
}
