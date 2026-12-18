import { z } from "zod";
import {
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_LENGTH,
  MIN_USERNAME_LENGTH,
  MAX_USERNAME_LENGTH,
} from "./constants";
import { truncates } from "bcryptjs";

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH)
  .max(MAX_PASSWORD_LENGTH)
  .refine((p) => !truncates(p), "Password exceeds 72 bytes");

export const usernameSchema = z
  .string()
  .min(MIN_USERNAME_LENGTH)
  .max(MAX_USERNAME_LENGTH);

export const userSchema = z.object({
  email: z.email(),
  password: passwordSchema,
  name: usernameSchema.optional(),
});
