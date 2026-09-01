export const AVATAR_PRESETS = [
  {
    id: "red-panda-host",
    name: "Red panda host",
    src: "/images/avatars/red-panda-host.webp",
  },
  {
    id: "capybara-strategist",
    name: "Capybara strategist",
    src: "/images/avatars/capybara-strategist.webp",
  },
  {
    id: "otter-explorer",
    name: "Otter explorer",
    src: "/images/avatars/otter-explorer.webp",
  },
  {
    id: "owl-thinker",
    name: "Owl thinker",
    src: "/images/avatars/owl-thinker.webp",
  },
  {
    id: "tuxedo-cat-host",
    name: "Tuxedo cat host",
    src: "/images/avatars/tuxedo-cat-host.webp",
  },
] as const;

export type AvatarPreset = (typeof AVATAR_PRESETS)[number];
