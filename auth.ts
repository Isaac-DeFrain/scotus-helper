import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";

import { authConfig } from "./auth.config";
import {
  clearLoginFailures,
  isLoginRateLimited,
  recordLoginFailure,
} from "./src/auth/loginAttempts";
import { verifyUserPassword } from "./src/db/users";
import { userSchema } from "./src/auth/schemas";

const credentialsSchema = userSchema.pick({ email: true, password: true });

export const oauthProviderIds = [
  ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET
    ? ["github"]
    : []),
  ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
    ? ["google"]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...(oauthProviderIds.includes("github")
      ? [
          GitHub({
            clientId: process.env.AUTH_GITHUB_ID!,
            clientSecret: process.env.AUTH_GITHUB_SECRET!,
          }),
        ]
      : []),
    ...(oauthProviderIds.includes("google")
      ? [
          Google({
            clientId: process.env.AUTH_GOOGLE_ID!,
            clientSecret: process.env.AUTH_GOOGLE_SECRET!,
          }),
        ]
      : []),
    Credentials({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;
        if (isLoginRateLimited(email)) {
          return null;
        }

        const user = await verifyUserPassword(email, password);
        if (!user) {
          recordLoginFailure(email);
          return null;
        }

        clearLoginFailures(email);
        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
        };
      },
    }),
  ],
});
