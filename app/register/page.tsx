import { redirect } from "next/navigation";

import { AuthForm } from "../AuthForm";
import styles from "../login.module.css";
import { auth } from "@/auth";
import { oauthProviderIds } from "@/auth";
import { safeCallbackUrl } from "@/src/auth/callbackUrl";
import { registerPageSubtitle } from "@/src/auth/registerSubtitle";

type RegisterPageProps = {
  searchParams: Promise<{ callbackUrl?: string | string[] }>;
};

export default async function RegisterPage({
  searchParams,
}: RegisterPageProps) {
  const callbackUrl = safeCallbackUrl((await searchParams).callbackUrl);

  const session = await auth();
  if (session?.user) {
    redirect(callbackUrl);
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Create an account</h1>
        <p className={styles.subtitle}>
          {registerPageSubtitle(oauthProviderIds)}
        </p>
        <AuthForm
          mode="register"
          providers={oauthProviderIds}
          callbackUrl={callbackUrl}
        />
      </div>
    </main>
  );
}
