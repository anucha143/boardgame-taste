import type { PublicProfileProjection } from "./privacy";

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
  const games = profile.games.slice(0, 4);
  const tasteTags = [
    ...profile.favoriteCategories,
    ...profile.favoriteMechanics,
  ].slice(0, 6);
  const stats = profile.publicStats;

  return (
    <div
      style={{
        width: 1080,
        height: 1350,
        display: "flex",
        flexDirection: "column",
        background:
          "linear-gradient(145deg, #f9f6ef 0%, #fffefa 58%, #dcefe9 100%)",
        color: "#17231e",
        padding: 72,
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
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#17231e",
              color: "#fffefa",
              fontSize: 34,
            }}
          >
            B
          </div>
          BoardgameTaste
        </div>
        <div
          style={{
            display: "flex",
            padding: "12px 20px",
            borderRadius: 999,
            background: "#dcefe9",
            color: "#116f5c",
            fontSize: 20,
            fontWeight: 800,
            letterSpacing: 2,
          }}
        >
          PLAYER PROFILE
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          marginTop: 68,
          gap: 34,
        }}
      >
        <div
          style={{
            width: 160,
            height: 160,
            borderRadius: 52,
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#f8ddcf",
            border: "8px solid #fffefa",
            boxShadow: "0 16px 36px rgba(23, 35, 30, 0.16)",
            fontSize: 52,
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
              width={160}
              height={160}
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
            width: 680,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 64,
              fontWeight: 900,
              letterSpacing: -3,
              lineHeight: 1.02,
            }}
          >
            {compactText(profile.displayName, 28)}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 12,
              fontSize: 28,
              color: "#65736d",
              fontWeight: 700,
            }}
          >
            @{profile.username}
          </div>
        </div>
      </div>

      {profile.bio && (
        <div
          style={{
            display: "flex",
            marginTop: 40,
            maxWidth: 900,
            color: "#4d5d56",
            fontSize: 28,
            lineHeight: 1.45,
          }}
        >
          {compactText(profile.bio, 180)}
        </div>
      )}

      <div
        style={{
          display: "flex",
          marginTop: 50,
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 2,
          color: "#116f5c",
        }}
      >
        GAMES THAT DEFINE MY TASTE
      </div>

      <div style={{ display: "flex", gap: 20, marginTop: 22 }}>
        {games.length > 0 ? (
          games.map((game, index) => (
            <div
              key={game.bggId}
              style={{
                width: 218,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  width: 218,
                  height: 276,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "hidden",
                  borderRadius: 24,
                  background: index % 2 === 0 ? "#315b49" : "#1d596b",
                  border: "5px solid #fffefa",
                  boxShadow: "0 14px 30px rgba(23, 35, 30, 0.13)",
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
                    width={218}
                    height={276}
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
                  fontSize: 20,
                  lineHeight: 1.2,
                  fontWeight: 800,
                }}
              >
                {compactText(game.title, 34)}
              </div>
            </div>
          ))
        ) : (
          <div
            style={{
              display: "flex",
              width: "100%",
              minHeight: 230,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 30,
              background: "#edf1ed",
              color: "#65736d",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            My taste shelf is just getting started.
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          marginTop: "auto",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 30,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {tasteTags.length > 0 && (
            <>
              <div
                style={{
                  display: "flex",
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: 2,
                  color: "#65736d",
                  whiteSpace: "nowrap",
                }}
              >
                MY TABLE LIKES
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 14,
                }}
              >
                {tasteTags.map((tag) => (
                  <div
                    key={tag}
                    style={{
                      display: "flex",
                      padding: "10px 16px",
                      borderRadius: 999,
                      background: "#dcefe9",
                      color: "#185c4d",
                      fontSize: 18,
                      fontWeight: 800,
                    }}
                  >
                    {compactText(tag, 24)}
                  </div>
                ))}
              </div>
            </>
          )}
          <div
            style={{
              display: "flex",
              marginTop: 30,
              color: "#65736d",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            {canonicalProfile}
          </div>
        </div>

        {stats && (
          <div
            style={{
              minWidth: 240,
              display: "flex",
              gap: 24,
              padding: "22px 26px",
              borderRadius: 28,
              background: "#17231e",
              color: "#fffefa",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 900 }}>
                {stats.totalSessions}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 16,
                  color: "#b8c5bf",
                  fontWeight: 700,
                }}
              >
                PLAYS
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 38, fontWeight: 900 }}>
                {stats.uniqueGames}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 16,
                  color: "#b8c5bf",
                  fontWeight: 700,
                }}
              >
                GAMES
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
