"use client";

import { Eye, Settings } from "lucide-react";
import Link from "next/link";

import { ProfileView } from "@/components/profile-view";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";
import { projectPublicProfile } from "@/modules/profiles/privacy";

export function ProfileClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { profile, library, plays } = useDemoStore();
  const projection = projectPublicProfile(
    profile.visibility === "private" ? { ...profile, visibility: "unlisted" } : profile,
    library,
    plays,
  );

  if (!projection) return null;
  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="inline-flex items-center gap-2 text-sm font-bold text-muted">
            <Eye aria-hidden="true" className="size-4 text-brand" />
            {m.profile.publicPreview}
          </p>
          <Link href={localizedPath(locale, "/settings")} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand">
            <Settings aria-hidden="true" className="size-4" />
            {m.profile.edit}
          </Link>
        </div>
      </div>
      <ProfileView locale={locale} profile={projection} preview />
    </>
  );
}
