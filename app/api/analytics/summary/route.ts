/**
 * Analytics summary endpoint
 *
 * Returns aggregate cost, duration, and per-step totals for persisted chat
 * exchanges. Used by the history sidebar header ("N queries · time · cost").
 * Always scoped to the signed-in user.
 */

import { NextResponse } from "next/server";

import { CHAT_DB_PATH } from "@/src/constants";
import { getAnalyticsSummary, openChatDb } from "@/src/db/chatDb";
import { analyticsFilterSchema, parseSearchParams } from "@/src/api/analytics";
import { requireSessionUserId } from "@/src/auth/requireSession";

/**
 * `GET /api/analytics/summary`
 *
 * Query params (see {@link analyticsFilterSchema}):
 * - `since`, `until` — optional Unix-epoch-second bounds on `created_at`
 *
 * @param req - Incoming request with optional filter query params
 * @returns JSON {@link AnalyticsSummary}, 401 if unauthenticated, or 500 on failure
 */
export async function GET(req: Request) {
  try {
    const session = await requireSessionUserId();
    if (session.error) return session.error;

    const params = parseSearchParams(new URL(req.url).searchParams);
    const filter = analyticsFilterSchema.parse(params);

    const db = openChatDb(CHAT_DB_PATH);
    try {
      const summary = await getAnalyticsSummary(db, {
        ...filter,
        userId: session.userId,
      });
      return NextResponse.json(summary);
    } finally {
      await db.destroy();
    }
  } catch (error) {
    console.error("Error in /api/analytics/summary:", error);
    return NextResponse.json(
      { error: "Failed to load analytics summary" },
      { status: 500 },
    );
  }
}
