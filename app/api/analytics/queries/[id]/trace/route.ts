/**
 * LangSmith trace endpoint for a single chat exchange
 *
 * Loads the persisted `langsmithTraceId` for an exchange, then fetches the
 * full run tree from LangSmith for the history detail page (run tree + step URLs).
 * Scoped to the signed-in user.
 */

import { NextResponse } from "next/server";

import { CHAT_DB_PATH } from "@/src/constants";
import { getChatExchange, openChatDb } from "@/src/db/chatDb";
import { exchangeIdParamSchema } from "@/src/api/analytics";
import { requireSessionUserId } from "@/src/auth/requireSession";
import { fetchLangSmithTrace } from "@/src/langsmith/langsmithTrace";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * `GET /api/analytics/queries/[id]/trace`
 *
 * Path param (see {@link exchangeIdParamSchema}):
 * - `id` — numeric exchange id from the list endpoint
 *
 * @param _req - Incoming request (unused; session provides identity)
 * @param context - Route context; `params.id` is the exchange id
 * @returns JSON {@link LangSmithTraceResult}, 401/404, or 500 on failure.
 *   When the exchange exists but has no trace id, returns 200 with `trace: null` and `unavailableReason`.
 */
export async function GET(_req: Request, context: RouteContext) {
  try {
    const session = await requireSessionUserId();
    if (session.error) return session.error;

    const rawParams = await context.params;
    const { id } = exchangeIdParamSchema.parse(rawParams);

    const db = openChatDb(CHAT_DB_PATH);
    try {
      const exchange = await getChatExchange(db, id, session.userId);
      if (!exchange) {
        return NextResponse.json(
          { error: "Exchange not found" },
          { status: 404 },
        );
      }

      if (!exchange.langsmithTraceId) {
        return NextResponse.json({
          trace: null,
          traceUrl: null,
          stepRunUrls: {},
          unavailableReason: "No LangSmith trace was recorded for this query.",
        });
      }

      const result = await fetchLangSmithTrace(exchange.langsmithTraceId);
      return NextResponse.json(result);
    } finally {
      await db.destroy();
    }
  } catch (error) {
    console.error("Error in /api/analytics/queries/[id]/trace:", error);
    return NextResponse.json(
      { error: "Failed to load LangSmith trace" },
      { status: 500 },
    );
  }
}
