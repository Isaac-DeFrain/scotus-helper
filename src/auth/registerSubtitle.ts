/**
 * Subtitle copy for the register page based on configured OAuth providers.
 */

function oauthLabel(providerId: string): string {
  if (providerId === "github") return "GitHub";
  if (providerId === "google") return "Google";
  return providerId;
}

/** One-line hint for `/register` when some or all OAuth providers are enabled. */
export function registerPageSubtitle(oauthProviderIds: string[]): string {
  if (oauthProviderIds.length === 0) {
    return "Register with email and password.";
  }

  const labels = oauthProviderIds.map(oauthLabel);
  if (labels.length === 1) {
    return `Register with email, or continue with ${labels[0]}.`;
  }

  const last = labels.at(-1);
  const rest = labels.slice(0, -1).join(", ");
  return `Register with email, or continue with ${rest} or ${last}.`;
}
