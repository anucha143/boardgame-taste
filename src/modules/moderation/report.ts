import { z } from "zod";

export const ReportReasonSchema = z.enum([
  "harassment",
  "explicit",
  "impersonation",
  "personal_info",
  "spam",
  "copyright",
  "other",
]);

export const CreateReportSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9_-]{2,29}$/),
    reason: ReportReasonSchema,
    details: z.string().trim().max(2000).default(""),
  })
  .strict();

export type CreateReportInput = z.infer<typeof CreateReportSchema>;

function secureRandom() {
  const value = new Uint32Array(1);
  globalThis.crypto.getRandomValues(value);
  return value[0]! / 2 ** 32;
}

export function createReportReference(now = new Date(), random = secureRandom) {
  const date = now.toISOString().slice(0, 10).replaceAll("-", "");
  const suffix = Math.floor(random() * 36 ** 5)
    .toString(36)
    .padStart(5, "0")
    .toLocaleUpperCase();
  return `MM-${date}-${suffix}`;
}
