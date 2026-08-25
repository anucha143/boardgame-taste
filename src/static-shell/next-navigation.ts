import { useMemo, useSyncExternalStore } from "react";

const LOCATION_CHANGE_EVENT = "boardgametaste:locationchange";
const SERVER_DISCOVER_URL = "https://boardgametaste.invalid/en/discover";
let historyPatched = false;

function patchHistory() {
  if (historyPatched) return;
  historyPatched = true;
  const pushState = window.history.pushState.bind(window.history);
  const replaceState = window.history.replaceState.bind(window.history);
  window.history.pushState = (...args: Parameters<History["pushState"]>) => {
    pushState(...args);
    window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT));
  };
  window.history.replaceState = (
    ...args: Parameters<History["replaceState"]>
  ) => {
    replaceState(...args);
    window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT));
  };
}

function subscribe(callback: () => void) {
  patchHistory();
  window.addEventListener("popstate", callback);
  window.addEventListener(LOCATION_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(LOCATION_CHANGE_EVENT, callback);
  };
}

function useLocationHref() {
  return useSyncExternalStore(
    subscribe,
    () => window.location.href,
    () => SERVER_DISCOVER_URL,
  );
}

export function usePathname() {
  return new URL(useLocationHref()).pathname;
}

export function useSearchParams() {
  const href = useLocationHref();
  return useMemo(() => new URL(href).searchParams, [href]);
}

export function useRouter() {
  return useMemo(
    () => ({
      push(href: string) {
        window.location.assign(href);
      },
      replace(href: string) {
        window.location.replace(href);
      },
      refresh() {
        window.location.reload();
      },
      back() {
        window.history.back();
      },
      forward() {
        window.history.forward();
      },
      prefetch() {
        return undefined;
      },
    }),
    [],
  );
}
