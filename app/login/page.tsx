import { redirect } from "next/navigation";

import { AuthForm } from "../AuthForm";
import styles from "../login.module.css";
import { auth } from "@/auth";
import { oauthProviderIds } from "@/auth";
import { safeCallbackUrl } from "@/src/auth/callbackUrl";

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const callbackUrl = safeCallbackUrl((await searchParams).callbackUrl);

  const session = await auth();
  if (session?.user) {
    redirect(callbackUrl);
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>U.S. Supreme Court Helper</h1>
        <p className={styles.subtitle}>
          Sign in to chat and view your history.
        </p>
        <AuthForm
          mode="login"
          providers={oauthProviderIds}
          callbackUrl={callbackUrl}
        />
      </div>
    </main>
  );
}
