import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;

export const PasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH)
  .regex(/[A-Z]/)
  .regex(/[a-z]/)
  .regex(/[0-9]/);

export function isValidPassword(value: string) {
  return PasswordSchema.safeParse(value).success;
}
