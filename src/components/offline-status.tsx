"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineStatus({ message }: { message: string }) {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 top-3 z-50 mx-auto flex max-w-xl items-center justify-center gap-2 rounded-xl border border-warning-strong bg-warning-soft px-4 py-3 text-sm font-semibold text-warning-ink shadow-lg"
    >
      <WifiOff aria-hidden="true" className="size-4 shrink-0" />
      {message}
    </div>
  );
}
