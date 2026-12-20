/**
 * Unit tests for legacy browser client user id validation.
 */

import { USER_ID_STORAGE_KEY } from "./constants";
import { exchangeReadUserIds, normalizeClientUserId } from "./clientUserId";

const LEGACY_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("normalizeClientUserId", () => {
  it("accepts a valid UUID", () => {
    expect(normalizeClientUserId(LEGACY_UUID)).toBe(LEGACY_UUID);
  });

  it("rejects empty and malformed values", () => {
    expect(normalizeClientUserId(null)).toBeUndefined();
    expect(normalizeClientUserId("")).toBeUndefined();
    expect(normalizeClientUserId("not-a-uuid")).toBeUndefined();
  });

  it("rejects OAuth-style session ids", () => {
    expect(normalizeClientUserId("github:12345")).toBeUndefined();
  });
});

describe("exchangeReadUserIds", () => {
  const sessionId = "github:12345";

  it("returns only the session id when legacy is absent", () => {
    expect(exchangeReadUserIds(sessionId)).toEqual([sessionId]);
  });

  it("includes legacy when it differs from the session", () => {
    expect(exchangeReadUserIds(sessionId, LEGACY_UUID)).toEqual([
      sessionId,
      LEGACY_UUID,
    ]);
  });

  it("deduplicates when legacy equals session", () => {
    expect(exchangeReadUserIds(LEGACY_UUID, LEGACY_UUID)).toEqual([
      LEGACY_UUID,
    ]);
  });
});

describe("USER_ID_STORAGE_KEY", () => {
  it("matches the pre-auth localStorage key", () => {
    expect(USER_ID_STORAGE_KEY).toBe("scotus-helper-user-id");
  });
});
