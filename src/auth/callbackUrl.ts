/**
 * Post-sign-in redirect target sanitizing.
 */

const DEFAULT_CALLBACK_URL = "/";

/**
 * Returns `raw` when it is a same-origin relative path, otherwise `"/"`.
 *
 * Rejects absolute URLs and protocol-relative forms (`//host`, `/\host`) that
 * browsers would resolve to another origin.
 */
export function safeCallbackUrl(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) {
    return DEFAULT_CALLBACK_URL;
  }

  if (raw.startsWith("//") || raw.startsWith("/\\")) {
    return DEFAULT_CALLBACK_URL;
  }

  return raw;
}

/** Appends a sanitized `callbackUrl` query param unless it is the default. */
export function withCallbackUrl(path: string, callbackUrl: string): string {
  if (callbackUrl === DEFAULT_CALLBACK_URL) {
    return path;
  }

  return `${path}?${new URLSearchParams({ callbackUrl }).toString()}`;
}
