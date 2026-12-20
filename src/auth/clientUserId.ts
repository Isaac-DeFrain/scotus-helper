/**
 * Pre-auth browser id from localStorage (`scotus-helper-user-id`).
 *
 * Used read-only after sign-in so legacy exchanges remain visible in history.
 */

import { clientUserIdSchema, USER_ID_STORAGE_KEY } from "./constants";

/** OAuth session ids use `provider:account`; never treat those as legacy client ids. */
const OAUTH_USER_ID_PATTERN = /^[a-z0-9]+:/i;

/**
 * Returns a validated legacy client UUID, or `undefined` when missing or invalid.
 */
export function normalizeClientUserId(
  value: string | null | undefined,
): string | undefined {
  if (value == null || value === "") {
    return undefined;
  }

  if (OAUTH_USER_ID_PATTERN.test(value)) {
    return undefined;
  }

  const parsed = clientUserIdSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

/**
 * User ids allowed when reading exchange list/detail for a signed-in session.
 */
export function exchangeReadUserIds(
  sessionUserId: string,
  clientUserId?: string | null,
): string[] {
  const legacyId = normalizeClientUserId(clientUserId);
  if (legacyId && legacyId !== sessionUserId) {
    return [sessionUserId, legacyId];
  }
  return [sessionUserId];
}

/**
 * Returns the stored legacy id from localStorage when running in the browser.
 */
export function getStoredClientUserId(): string | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }

  try {
    return normalizeClientUserId(localStorage.getItem(USER_ID_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

/**
 * Appends `clientUserId` to a URL when a legacy id is stored in the browser.
 */
export function withClientUserIdQuery(url: string): string {
  const clientUserId = getStoredClientUserId();
  if (!clientUserId) {
    return url;
  }

  const parsed = new URL(url, window.location.origin);
  parsed.searchParams.set("clientUserId", clientUserId);
  return `${parsed.pathname}${parsed.search}`;
}
