import QRCode from "qrcode";
import { catalogText } from "@/modules/catalog/catalog-text";

export type InviteKind = "favorite" | "owned";
export interface InviteGame {
  bggId: number;
  title: string;
  hasCover?: boolean;
}
export interface InviteCard {
  kind: InviteKind;
  message?: string;
  displayName: string;
  username: string;
  avatarUrl?: string;
  url: string;
  privateProfile: boolean;
  games: InviteGame[];
}
export const inviteCopy = {
  favorite: {
    label: "Games I love",
    headline: "Love these games?",
    invitation: "Let’s play together.",
    download: "Download favorite games card",
  },
  owned: {
    label: "Games I can bring",
    headline: "I’ll bring the games.",
    invitation: "Let’s make a game night.",
    download: "Download owned games card",
  },
} as const;

async function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    const timer = window.setTimeout(() => {
      image.src = "";
      resolve(null);
    }, 8000);
    image.onload = () => {
      clearTimeout(timer);
      resolve(image);
    };
    image.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    image.src = src;
  });
}

export async function renderInviteCard(card: InviteCard): Promise<Blob> {
  const games = card.games.slice(0, 9);
  const copy = inviteCopy[card.kind];
  const [avatar, covers, qr] = await Promise.all([
    card.avatarUrl ? loadImage(card.avatarUrl) : null,
    Promise.all(
      games.map((game) =>
        game.hasCover ? loadImage(`/api/catalog/covers/${game.bggId}`) : null,
      ),
    ),
    card.privateProfile
      ? null
      : QRCode.toDataURL(card.url, {
          width: 192,
          margin: 2,
          errorCorrectionLevel: "M",
        }).then(loadImage),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  const ctx = context;
  const ink = "#172c25",
    green = "#176e59",
    cream = "#faf6ed";
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    radius = 20,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
  }
  function text(
    value: string,
    x: number,
    y: number,
    size: number,
    color = ink,
    weight = 700,
  ) {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Arial, sans-serif`;
    ctx.fillText(value, x, y);
  }
  function lines(
    value: string,
    x: number,
    y: number,
    width: number,
    size: number,
    maxLines = 2,
  ) {
    ctx.font = `700 ${size}px Arial, sans-serif`;
    ctx.fillStyle = ink;
    function drawLine(content: string, baseline: number, truncated = false) {
      let fitted = content.trim();
      if (truncated || ctx.measureText(fitted).width > width) {
        while (fitted && ctx.measureText(fitted + "…").width > width) {
          fitted = fitted.slice(0, -1).trimEnd();
        }
        fitted += "…";
      }
      ctx.fillText(fitted, x, baseline);
    }
    let line = "",
      row = 0;
    for (const word of catalogText(value).trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        if (row === maxLines - 1) {
          drawLine(line, y + row * (size + 7), true);
          return;
        }
        drawLine(line, y + row * (size + 7));
        line = word;
        row++;
      } else line = next;
    }
    drawLine(line, y + row * (size + 7));
  }
  ctx.fillStyle = cream;
  ctx.fillRect(0, 0, 1080, 1350);
  box(0, 0, 1080, 16, green, 0);
  text("BoardgameTaste", 64, 78, 30);
  box(744, 39, 272, 54, "#e0eee4", 27);
  text(copy.label.toUpperCase(), 766, 73, 19, green);
  box(64, 130, 100, 100, "#e0eee4", 50);
  if (avatar) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(114, 180, 50, 0, Math.PI * 2);
    ctx.clip();
    const size = Math.min(avatar.naturalWidth, avatar.naturalHeight);
    ctx.drawImage(
      avatar,
      (avatar.naturalWidth - size) / 2,
      (avatar.naturalHeight - size) / 2,
      size,
      size,
      64,
      130,
      100,
      100,
    );
    ctx.restore();
  } else text(card.displayName.slice(0, 1).toUpperCase(), 99, 196, 44, green);
  lines(card.displayName, 188, 174, 826, 37, 1);
  text(`@${card.username}`, 188, 211, 24, "#5c7165", 500);
  text(
    card.kind === "favorite"
      ? "My Favorite Board Games"
      : "My Board Games",
    64,
    292,
    46,
  );
  if (card.message) lines(card.message.slice(0, 140), 64, 338, 952, 27, 2);
  const columns = games.length === 1 ? 1 : games.length <= 4 ? 2 : 3;
  const rows = Math.max(1, Math.ceil(games.length / columns));
  const gridTop = card.message ? 400 : 330;
  const tileHeight = (1150 - gridTop - (rows - 1) * 20) / rows;
  const titleSpace = rows === 3 ? 76 : 90;
  const coverHeight = tileHeight - titleSpace;
  const gap = 20,
    width = (952 - gap * (columns - 1)) / columns;
  games.forEach((game, i) => {
    const x = 64 + (i % columns) * (width + gap),
      y = gridTop + Math.floor(i / columns) * (tileHeight + 20);
    box(x, y, width, tileHeight, "#ffffff");
    box(x + 10, y + 10, width - 20, coverHeight, "#e6ece3", 12);
    const cover = covers[i];
    if (cover) {
      const scale = Math.min(
        (width - 36) / cover.naturalWidth,
        (coverHeight - 16) / cover.naturalHeight,
      );
      const w = cover.naturalWidth * scale,
        h = cover.naturalHeight * scale;
      ctx.drawImage(
        cover,
        x + (width - w) / 2,
        y + 10 + coverHeight / 2 - h / 2,
        w,
        h,
      );
    } else {
      text("LET’S PLAY", x + 22, y + 10 + coverHeight / 2, 23, green);
    }
    lines(
      game.title,
      x + 16,
      y + coverHeight + 30,
      width - 32,
      rows === 3 ? 19 : 24,
    );
  });
  text("BoardgameTaste", 64, 1250, 24, green);
  if (qr) {
    text("Scan to view my profile", 540, 1250, 22, ink, 500);
    ctx.drawImage(qr, 872, 1180, 144, 144);
  }
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG unavailable"))),
      "image/png",
    ),
  );
}
