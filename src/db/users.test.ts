/**
 * Tests for password-authenticated users stored in chat.db.
 */

import { openChatDb } from "./chatDb";
import { EmailAlreadyExistsError, insertUser } from "./users";
import { compare } from "bcryptjs";

describe("users table", () => {
  it("stores hashed passwords and looks them up by email", async () => {
    const db = openChatDb(":memory:");

    const email = "Alice@Example.com";
    const password = "secret-password";
    const name = "Alice";
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const created = await insertUser(db, {
        email,
        password,
        name,
      });

      expect(created.email).toBe(normalizedEmail);
      expect(created.name).toBe(name);

      const row = await db
        .selectFrom("users")
        .selectAll()
        .where("email", "=", normalizedEmail)
        .executeTakeFirstOrThrow();

      expect(row.password_hash).not.toBe(password);
      await expect(compare(password, row.password_hash)).resolves.toBe(true);
      await expect(compare("wrong-password", row.password_hash)).resolves.toBe(
        false,
      );
    } finally {
      await db.destroy();
    }
  });

  it("rejects duplicate emails", async () => {
    const db = openChatDb(":memory:");

    try {
      await insertUser(db, {
        email: "dup@example.com",
        password: "password1!",
      });

      await expect(
        insertUser(db, {
          email: "DUP@example.com",
          password: "password2!",
        }),
      ).rejects.toThrow(EmailAlreadyExistsError);
    } finally {
      await db.destroy();
    }
  });
});
