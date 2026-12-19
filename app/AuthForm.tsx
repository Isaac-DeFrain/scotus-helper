"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

import styles from "./login.module.css";
import { MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH } from "@/src/auth/constants";
import type { oauthProviderIds } from "@/auth";
import { withCallbackUrl } from "@/src/auth/callbackUrl";

type AuthFormMode = "login" | "register";

type AuthFormProps = {
  mode: AuthFormMode;
  providers: typeof oauthProviderIds;
  /** Sanitized post-sign-in target (see `safeCallbackUrl`). */
  callbackUrl: string;
};

/**
 * Shared email/password form plus OAuth buttons for login and register pages.
 */
export function AuthForm({ mode, providers, callbackUrl }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const isRegister = mode === "register";

  async function handleCredentialsSubmit(
    event: React.SubmitEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      if (isRegister) {
        const registerRes = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            password,
            ...(name.trim() ? { name: name.trim() } : {}),
          }),
        });

        if (!registerRes.ok) {
          const data = (await registerRes.json().catch(() => null)) as {
            error?: string;
          } | null;
          setError(data?.error ?? "Could not create account.");
          return;
        }
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (result?.error) {
        setError(
          isRegister
            ? "Account created, but sign-in failed. Try signing in."
            : "Invalid email or password.",
        );
        return;
      }

      router.push(result?.url ?? callbackUrl);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.authPanel}>
      <div className={styles.oauthRow}>
        <button
          type="button"
          className={styles.oauthButton}
          hidden={!providers.includes("github")}
          onClick={() => signIn("github", { callbackUrl })}
        >
          <Image src="/github.svg" alt="" width={20} height={20} />
          Continue with GitHub
        </button>
        <button
          type="button"
          className={styles.oauthButton}
          hidden={!providers.includes("google")}
          onClick={() => signIn("google", { callbackUrl })}
        >
          <Image src="/google.svg" alt="" width={20} height={20} />
          Continue with Google
        </button>
      </div>

      <div className={styles.divider} role="separator">
        <span>or</span>
      </div>

      <form className={styles.form} onSubmit={handleCredentialsSubmit}>
        {isRegister ? (
          <label className={styles.field}>
            <span>Name (optional)</span>
            <input
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={pending}
            />
          </label>
        ) : null}

        <label className={styles.field}>
          <span>Email</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={pending}
          />
        </label>

        <label className={styles.field}>
          <span>Password</span>
          <input
            type="password"
            name="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
            minLength={MIN_PASSWORD_LENGTH}
            maxLength={MAX_PASSWORD_LENGTH}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={pending}
          />
        </label>

        {error ? <p className={styles.error}>{error}</p> : null}

        <button type="submit" className={styles.submit} disabled={pending}>
          {pending
            ? isRegister
              ? "Creating account…"
              : "Signing in…"
            : isRegister
              ? "Create account"
              : "Sign in with email"}
        </button>
      </form>

      <p className={styles.switchMode}>
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link
              href={withCallbackUrl("/login", callbackUrl)}
              className={styles.switchLink}
            >
              Sign in
            </Link>
          </>
        ) : (
          <>
            Need an account?{" "}
            <Link
              href={withCallbackUrl("/register", callbackUrl)}
              className={styles.switchLink}
            >
              Register
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
