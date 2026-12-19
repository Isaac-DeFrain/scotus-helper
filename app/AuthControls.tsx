"use client";

import { signOut, useSession } from "next-auth/react";

import styles from "./page.module.css";

/**
 * Shows the signed-in identity and a sign-out control in the footer chrome.
 */
export function AuthControls() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className={styles.authControls} aria-hidden />;
  }

  if (!session?.user) {
    return null;
  }

  const label = session.user.name || session.user.email || "Signed in";
  return (
    <div className={styles.authControls}>
      <span
        className={styles.authUserLabel}
        title={session.user.email ?? label}
      >
        {label}
      </span>
      <button
        type="button"
        className={styles.authSignOut}
        onClick={async () => {
          await signOut({ redirectTo: "/login" });
        }}
      >
        Sign out
      </button>
    </div>
  );
}
