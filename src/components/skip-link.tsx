"use client";

import { MouseEvent } from "react";

export function SkipLink({ label }: { label: string }) {
  function focusMain(event: MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById("main-content");
    if (!target) return;
    event.preventDefault();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }

  return (
    <a
      className="skip-link"
      href="#main-content"
      tabIndex={0}
      onClick={focusMain}
    >
      {label}
    </a>
  );
}
