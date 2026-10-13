export function EmptyShelfArt() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 180 100"
      className="mx-auto mb-3 h-24 w-44 max-w-full"
    >
      <rect
        x="12"
        y="78"
        width="156"
        height="8"
        rx="3"
        fill="var(--color-ink)"
      />
      <rect
        x="22"
        y="28"
        width="27"
        height="50"
        rx="4"
        fill="var(--color-brand)"
      />
      <path d="M30 40h11M30 46h11M30 66h11" stroke="white" strokeWidth="3" />
      <rect
        x="54"
        y="16"
        width="30"
        height="62"
        rx="4"
        fill="var(--color-accent)"
      />
      <path d="m69 29 7 7-7 7-7-7Z" fill="white" />
      <rect
        x="91"
        y="56"
        width="63"
        height="22"
        rx="4"
        fill="var(--color-brand)"
      />
      <rect
        x="95"
        y="36"
        width="55"
        height="17"
        rx="4"
        fill="var(--color-accent)"
      />
      <path d="M108 44h28M105 67h35" stroke="white" strokeWidth="3" />
      <path d="M25 86v8M155 86v8" stroke="var(--color-ink)" strokeWidth="6" />
    </svg>
  );
}
