/**
 * Server helpers for requiring an authenticated Auth.js session.
 */

import { NextResponse } from "next/server";

import { auth } from "@/auth";

export type SessionUserId =
  | { userId: string; error?: undefined }
  | { userId?: undefined; error: NextResponse };

/**
 * Returns the signed-in user's id, or a 401 JSON response when unauthenticated.
 */
export async function requireSessionUserId(): Promise<SessionUserId> {
  const session = await auth();
  const userId = session?.user?.id;

  if (!userId) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  return { userId };
}
