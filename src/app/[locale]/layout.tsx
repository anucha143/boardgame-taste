import "@fontsource-variable/noto-sans-thai/index.css";
import "./globals.css";

import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { OfflineStatus } from "@/components/offline-status";
import { Providers } from "@/components/providers";
import { SkipLink } from "@/components/skip-link";
import { env } from "@/lib/env";
import { getSiteUrl } from "@/lib/seo";
import {
  getMessages,
  getTextDirection,
  isLocale,
  SUPPORTED_LOCALES,
} from "@/i18n";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f5ef",
  colorScheme: "light",
};

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  return {
    metadataBase: getSiteUrl(),
    title: {
      default: `${messages.brand.productName} — ${messages.brand.tagline}`,
      template: `%s · ${messages.brand.productName}`,
    },
    description: messages.landing.metaDescription,
    applicationName: messages.brand.productName,
    creator: messages.brand.productName,
    publisher: messages.brand.productName,
    category: "board games",
    verification: env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined,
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
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const messages = getMessages(locale);

  return (
    <html
      lang={locale}
      dir={getTextDirection(locale)}
      data-scroll-behavior="smooth"
    >
      <body>
        <SkipLink label={messages.common.accessibility.skipToContent} />
        <div className="app-root">
          <Providers dataMode={env.APP_DATA_MODE}>{children}</Providers>
        </div>
        <OfflineStatus message={messages.common.states.offline} />
      </body>
    </html>
  );
}
