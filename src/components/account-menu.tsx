"use client";

import { BookHeart, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { CurrentUserAvatar } from "@/components/current-user-avatar";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { signOutToLocalizedLanding } from "@/modules/auth/sign-out.client";
import { useDemoStore } from "@/modules/demo/store";

const HOVER_CLOSE_DELAY_MS = 180;
const HOVER_OPEN_DELAY_MS = 100;

export function AccountMenu({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const store = useDemoStore();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openAtPointerDown = useRef(false);
  const suppressFocusOpen = useRef(false);
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const cancelClose = useCallback(() => {
    if (!closeTimer.current) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = null;
  }, []);

  const cancelOpen = useCallback(() => {
    if (!openTimer.current) return;
    clearTimeout(openTimer.current);
    openTimer.current = null;
  }, []);

  function openMenu() {
    cancelOpen();
    cancelClose();
    setOpen(true);
  }

  const closeMenu = useCallback(
    ({ restoreFocus = false } = {}) => {
      cancelClose();
      cancelOpen();
      setOpen(false);
      if (restoreFocus) {
        suppressFocusOpen.current = true;
        triggerRef.current?.focus();
        queueMicrotask(() => {
          suppressFocusOpen.current = false;
        });
      }
    },
    [cancelClose, cancelOpen],
  );

  function scheduleOpen() {
    cancelOpen();
    cancelClose();
    openTimer.current = setTimeout(openMenu, HOVER_OPEN_DELAY_MS);
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => closeMenu(), HOVER_CLOSE_DELAY_MS);
  }

  function menuItems() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>("[role='menuitem']") ?? [],
    );
  }

  function focusItem(position: "first" | "last") {
    requestAnimationFrame(() => {
      const items = menuItems();
      items[position === "first" ? 0 : items.length - 1]?.focus();
    });
  }

  useEffect(
    () => () => {
      cancelOpen();
      cancelClose();
    },
    [cancelClose, cancelOpen],
  );

  useEffect(() => {
    if (!open) return;
    function closeFromOutside(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) closeMenu();
    }
    function closeFromEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeMenu({ restoreFocus: true });
    }
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("keydown", closeFromEscape);
    return () => {
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("keydown", closeFromEscape);
    };
  }, [closeMenu, open]);

  function handlePointerEnter(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") scheduleOpen();
  }

  function handlePointerLeave(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") {
      cancelOpen();
      scheduleClose();
    }
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (
      event.target === triggerRef.current &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      openMenu();
      focusItem("first");
      return;
    }
    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      openMenu();
      focusItem(event.key === "ArrowDown" ? "first" : "last");
      return;
    }
    if (!open || !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key))
      return;
    event.preventDefault();
    const items = menuItems();
    if (items.length === 0) return;
    if (event.key === "Home" || event.key === "End") {
      items[event.key === "Home" ? 0 : items.length - 1]?.focus();
      return;
    }
    const current = items.indexOf(document.activeElement as HTMLElement);
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const next =
      current < 0 ? (delta > 0 ? 0 : items.length - 1) : current + delta;
    items[(next + items.length) % items.length]?.focus();
  }

  async function signOut() {
    closeMenu();
    setSigningOut(true);
    await signOutToLocalizedLanding({ locale, signOut: store.signOut });
  }

  const items = [
    {
      label: m.profile.title,
      href: localizedPath(locale, "/profile"),
      icon: UserRound,
    },
    {
      label: m.navigation.myGames,
      href: localizedPath(locale, "/library"),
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
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onFocus={() => {
        if (!suppressFocusOpen.current) openMenu();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) scheduleClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={m.navigation.accountMenu}
        aria-controls={open ? menuId : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={() => {
          cancelOpen();
          openAtPointerDown.current = open;
        }}
        onClick={(event) => {
          cancelClose();
          setOpen(event.detail === 0 ? !open : !openAtPointerDown.current);
        }}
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
              @{store.profile.username}
            </p>
          </div>
          <nav
            id={menuId}
            aria-label={m.navigation.accountMenu}
            className="mt-1 grid gap-1"
            role="menu"
          >
            {items.map(({ label, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                role="menuitem"
                onClick={() => closeMenu()}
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
              {m.navigation.signOut}
            </button>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
