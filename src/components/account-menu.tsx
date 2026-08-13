"use client";

import { BookHeart, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { CurrentUserAvatar } from "@/components/current-user-avatar";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function AccountMenu({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const store = useDemoStore();
  const menuRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const username = store.profile.username;

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  useEffect(() => {
    function closeFromOutside(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function closeFromEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuRef.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromEscape);
    };
  }, []);

  function openMenu() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(true);
  }

  function scheduleClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      setOpen(false);
    }, 180);
  }

  async function signOut() {
    setSigningOut(true);
    try {
      const response = await fetch("/api/auth/sign-out", { method: "POST" });
      if (!response.ok) throw new Error("sign out failed");
      window.location.replace(localizedPath(locale, "/"));
    } catch {
      setSigningOut(false);
    }
  }

  const items = [
    {
      label: "My Profile",
      href: localizedPath(locale, `/u/${username}`),
      icon: UserRound,
    },
    {
      label: "My Games",
      href: localizedPath(locale, `/u/${username}/collection`),
      icon: BookHeart,
    },
    {
      label: m.navigation.settings,
      href: localizedPath(locale, "/settings"),
      icon: Settings,
    },
  ];

  return (
    <div
      ref={menuRef}
      className="relative"
      onMouseEnter={openMenu}
      onMouseLeave={scheduleClose}
      onFocus={openMenu}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) scheduleClose();
      }}
    >
      <button
        type="button"
        aria-label={m.navigation.accountMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={openMenu}
        className="hover:ring-brand/25 focus-visible:outline-brand flex cursor-pointer rounded-full hover:ring-3 focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <CurrentUserAvatar
          authenticated={store.authenticated}
          dataMode={store.dataMode}
          displayName={store.profile.displayName}
          hydrated={store.hydrated}
        />
      </button>
      {open ? (
        <div className="border-line bg-surface shadow-card absolute top-[calc(100%+.65rem)] right-0 z-50 w-60 rounded-2xl border p-2">
          <div className="border-line border-b px-3 py-2.5">
            <p className="truncate font-black">{store.profile.displayName}</p>
            <p className="text-muted truncate text-xs font-semibold">
              @{username}
            </p>
          </div>
          <nav
            aria-label={m.navigation.accountMenu}
            className="mt-1 grid gap-1"
            role="menu"
          >
            {items.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="hover:bg-brand-soft focus-visible:outline-brand flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                <Icon aria-hidden="true" className="text-muted size-4" />
                {label}
              </Link>
            ))}
            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={() => void signOut()}
              className="text-danger hover:bg-danger-soft focus-visible:outline-danger flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-bold disabled:cursor-wait disabled:opacity-60"
            >
              <LogOut aria-hidden="true" className="size-4" />
              {signingOut ? "Logging out…" : "Logout"}
            </button>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
