import { z } from "zod";

// user password constraints
export const MIN_PASSWORD_LENGTH = 16;
export const MAX_PASSWORD_LENGTH = 72;

// username constraints
export const MIN_USERNAME_LENGTH = 3;
export const MAX_USERNAME_LENGTH = 42;

// user ids for legacy browser local storage
export const USER_ID_STORAGE_KEY = "scotus-helper-user-id";
export const clientUserIdSchema = z.uuid();
