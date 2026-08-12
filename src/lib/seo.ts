import type { Metadata } from "next";

const PRODUCT_NAME = "BoardgameTaste";
const PRODUCTION_URL = "https://boardgame-taste.vercel.app";

export const NO_INDEX_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
  nocache: true,
};

export function getSiteUrl() {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return new URL(configured || PRODUCTION_URL);
}

export function absoluteUrl(path: string) {
  return new URL(path, getSiteUrl()).toString();
}

export function summarizeForSearch(value: string | null | undefined) {
  if (!value) return undefined;
  const plainText = value
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (plainText.length <= 158) return plainText;
  return `${plainText.slice(0, 155).replace(/\s+\S*$/, "")}…`;
}

export function buildPublicMetadata({
  title,
  description,
  path,
  type = "website",
  images,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article" | "profile";
  images?: NonNullable<Metadata["openGraph"]>["images"];
}): Metadata {
  const canonical = absoluteUrl(path);
  const socialTitle = `${title} | ${PRODUCT_NAME}`;
  const socialImages = images ?? [
    {
      url: absoluteUrl("/en/opengraph-image"),
      width: 1_200,
      height: 630,
      alt: "BoardgameTaste board game finder and play tracker",
    },
  ];

  return {
    title: { absolute: socialTitle },
    description,
    alternates: {
      canonical,
      languages: { en: canonical },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title: socialTitle,
      description,
      url: canonical,
      siteName: PRODUCT_NAME,
      locale: "en_US",
      type,
      images: socialImages,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
      images: socialImages,
    },
  };
}
