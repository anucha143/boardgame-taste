import { z } from "zod";

import type {
  DemoPlay,
  DemoProfile,
  GameStatus,
  LibraryEntry,
} from "@/modules/demo/types";

z.config({ jitless: true });

export const GameStatusSchema = z.enum([
  "favorite",
  "wantToPlay",
  "played",
  "owned",
  "wantToBuy",
  "learning",
  "disliked",
]);

export const LibraryEntrySchema = z
  .object({
    gameId: z.number().int().positive(),
    statuses: z.array(GameStatusSchema).max(7),
    personalRating: z.number().min(1).max(10).optional(),
    note: z.string().max(2_000).optional(),
    pinned: z.boolean().optional(),
    pinPosition: z.number().int().min(1).max(6).optional(),
    addedAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .strict()
  .transform((entry) => ({
    ...entry,
    statuses: [...new Set(entry.statuses)] as GameStatus[],
  }));

export const PlaySchema = z
  .object({
    id: z.uuid(),
    gameId: z.number().int().positive(),
    playedOn: z.iso.date(),
    durationMinutes: z.number().int().min(1).max(1_440).optional(),
    playerCount: z.number().int().min(1).max(99).optional(),
    location: z.string().trim().max(120).optional(),
    result: z.string().max(500).optional(),
    note: z.string().max(2_000).optional(),
    participants: z
      .array(
        z
          .object({
            id: z.uuid(),
            name: z.string().trim().min(1).max(80),
            memberUsername: z
              .string()
              .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/)
              .optional(),
            result: z.string().max(300).optional(),
            isWinner: z.boolean().optional(),
          })
          .strict(),
      )
      .max(99)
      .optional(),
  })
  .strict();

const BoundedRangeSchema = (minimum: number, maximum: number) =>
  z
    .tuple([
      z.number().min(minimum).max(maximum),
      z.number().min(minimum).max(maximum),
    ])
    .refine(([min, max]) => min <= max, {
      message: "Range minimum must not exceed maximum.",
    });

export const ContactLinkSchema = z
  .object({
    label: z.string().trim().min(1).max(40),
    url: z
      .string()
      .trim()
      .max(500)
      .refine((value) => {
        try {
          return ["http:", "https:"].includes(new URL(value).protocol);
        } catch {
          return false;
        }
      }, "Contact links must use an HTTP or HTTPS URL."),
  })
  .strict();

export const ContactLinksSchema = z.array(ContactLinkSchema).max(5);
export const ProfilePlayStyleSchema = z.enum([
  "casual",
  "competitive",
  "cooperative",
  "strategic",
  "social",
  "solo",
  "thematic",
  "party",
]);

export const ProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/),
    bio: z.string().max(300),
    area: z.string().max(80),
    timeZone: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value }).format();
          return true;
        } catch {
          return false;
        }
      }, "Invalid IANA time zone."),
    experience: z.enum([
      "unspecified",
      "beginner",
      "intermediate",
      "experienced",
    ]),
    playStyle: z.enum([
      "unspecified",
      "casual",
      "competitive",
      "cooperative",
      "mixed",
    ]),
    playStyles: z
      .array(ProfilePlayStyleSchema)
      .max(3)
      .refine((styles) => new Set(styles).size === styles.length)
      .default([]),
    openToInvites: z.boolean(),
    visibility: z.enum(["public", "unlisted", "private"]),
    showArea: z.boolean(),
    showInterests: z.boolean(),
    showPlayStyles: z.boolean().default(false),
    showLibrary: z.boolean(),
    showRecentPlays: z.boolean(),
    showContactLinks: z.boolean(),
    contactLinks: ContactLinksSchema,
    preferredPlayers: BoundedRangeSchema(1, 99),
    preferredDuration: BoundedRangeSchema(1, 1_440),
    preferredComplexity: BoundedRangeSchema(0, 5),
    favoriteMechanics: z.array(z.string().trim().min(1).max(300)).max(30),
    favoriteCategories: z.array(z.string().trim().min(1).max(300)).max(30),
  })
  .strict();

export const AccountStateSchema = z
  .object({
    library: z.array(LibraryEntrySchema).max(5_000),
    plays: z.array(PlaySchema).max(10_000),
    profile: ProfileSchema,
    hiddenRecommendations: z.array(z.number().int().positive()).max(1_000),
  })
  .strict()
  .superRefine((state, context) => {
    const uniqueLibrary = new Set(state.library.map((entry) => entry.gameId));
    if (uniqueLibrary.size !== state.library.length) {
      context.addIssue({
        code: "custom",
        path: ["library"],
        message: "Library game ids must be unique.",
      });
    }
    const pinned = state.library.filter((entry) => entry.pinned);
    if (pinned.length > 6) {
      context.addIssue({
        code: "custom",
        path: ["library"],
        message: "No more than six games may be pinned.",
      });
    }
    const positions = pinned.map((entry) => entry.pinPosition);
    if (
      positions.some((position) => position === undefined) ||
      new Set(positions).size !== positions.length ||
      state.library.some(
        (entry) => !entry.pinned && entry.pinPosition !== undefined,
      )
    ) {
      context.addIssue({
        code: "custom",
        path: ["library"],
        message: "Pinned games must have unique positions from one to six.",
      });
    }

    const uniquePlays = new Set(state.plays.map((play) => play.id));
    if (uniquePlays.size !== state.plays.length) {
      context.addIssue({
        code: "custom",
        path: ["plays"],
        message: "Play ids must be unique.",
      });
    }

    if (
      new Set(state.hiddenRecommendations).size !==
      state.hiddenRecommendations.length
    ) {
      context.addIssue({
        code: "custom",
        path: ["hiddenRecommendations"],
        message: "Hidden recommendation ids must be unique.",
      });
    }
  });

export interface AccountState {
  library: LibraryEntry[];
  plays: DemoPlay[];
  profile: DemoProfile;
  hiddenRecommendations: number[];
}

export function parseAccountState(input: unknown): AccountState {
  return AccountStateSchema.parse(input) as AccountState;
}
