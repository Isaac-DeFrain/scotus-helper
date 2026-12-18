/**
 * Credential-user accounts stored in the chat analytics SQLite database.
 */

import { compare, hash } from "bcryptjs";
import type { Kysely } from "kysely";
import type { z } from "zod";

import { CHAT_DB_PATH } from "../constants";
import { openChatDb, type ChatDatabase } from "./chatDb";
import { randomUUID } from "crypto";
import { userSchema } from "../auth/schemas";
import { normalizeEmail } from "../auth/email";

const BCRYPT_ROUNDS = 12;
const decoyHash: Promise<string> = hash(randomUUID(), BCRYPT_ROUNDS);

export type AuthUserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
  created_at: number;
};

export type PublicAuthUser = {
  id: string;
  email: string;
  name: string | null;
};

export class EmailAlreadyExistsError extends Error {
  name = "EmailAlreadyExistsError";
  message = "Email already exists";
}

function isUniqueEmailViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "SQLITE_CONSTRAINT_UNIQUE"
  );
}

export async function insertUser(
  db: Kysely<ChatDatabase>,
  input: z.infer<typeof userSchema> & { id?: string },
): Promise<PublicAuthUser> {
  const email = normalizeEmail(input.email);
  const passwordHash = await hash(input.password, BCRYPT_ROUNDS);
  const id = input.id ?? randomUUID();
  const name = input.name?.trim() || null;
  try {
    await db
      .insertInto("users")
      .values({ id, email, password_hash: passwordHash, name })
      .execute();
    return { id, email, name };
  } catch (error) {
    if (isUniqueEmailViolation(error)) {
      throw new EmailAlreadyExistsError();
    }
    throw error;
  }
}

/**
 * Creates a password-authenticated user.
 *
 * @throws If the email is already registered
 */
export async function createUserWithPassword(
  input: z.infer<typeof userSchema>,
): Promise<PublicAuthUser> {
  const db = openChatDb(CHAT_DB_PATH);
  try {
    return await insertUser(db, input);
  } finally {
    await db.destroy();
  }
}

/**
 * Looks up a user by email and verifies the password.
 *
 * @returns The public user on success, or null when email/password is wrong
 */
export async function verifyUserPassword(
  email: string,
  password: string,
): Promise<PublicAuthUser | null> {
  const normalized = normalizeEmail(email);
  const db = openChatDb(CHAT_DB_PATH);
  try {
    const row = await db
      .selectFrom("users")
      .select(["id", "email", "password_hash", "name"])
      .where("email", "=", normalized)
      .executeTakeFirst();

    if (!row) {
      // avoid timing attacks
      await compare(password, await decoyHash);
      return null;
    }

    const ok = await compare(password, row.password_hash);
    if (!ok) {
      return null;
    }

    return { id: row.id, email: row.email, name: row.name };
  } finally {
    await db.destroy();
  }
}
