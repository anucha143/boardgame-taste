import { notFound } from "next/navigation";

import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { getMessages, isLocale } from "@/i18n";

export default async function AppStaticShell({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <MemberStaticPlaceholder
      locale={locale}
      route="auto"
      title={getMessages(locale).brand.productName}
    />
  );
}
