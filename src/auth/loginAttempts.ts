/**
 * Simple in-memory brute-force guard for credentials sign-in.
 *
 * Limits failed attempts per email within a sliding window. Process-local only
 * (resets on restart); adequate for a single app container.
 */

import { normalizeEmail } from "./email";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 10;

type AttemptBucket = {
  failures: number;
  windowStartedAt: number;
};

const attemptsByEmail = new Map<string, AttemptBucket>();

/**
 * Returns true when the email is currently locked out after too many failures.
 */
export function isLoginRateLimited(email: string): boolean {
  const key = normalizeEmail(email);
  const bucket = attemptsByEmail.get(key);

  if (!bucket) return false;

  if (Date.now() - bucket.windowStartedAt > WINDOW_MS) {
    attemptsByEmail.delete(key);
    return false;
  }

  return bucket.failures >= MAX_FAILURES;
}

/** Records a failed credentials attempt for rate limiting. */
export function recordLoginFailure(email: string): void {
  const key = normalizeEmail(email);
  const now = Date.now();
  const bucket = attemptsByEmail.get(key);

  if (!bucket || now - bucket.windowStartedAt > WINDOW_MS) {
    attemptsByEmail.set(key, { failures: 1, windowStartedAt: now });
    return;
  }

  bucket.failures += 1;
}

/** Clears the failure window after a successful credentials sign-in. */
export function clearLoginFailures(email: string): void {
  attemptsByEmail.delete(normalizeEmail(email));
}
