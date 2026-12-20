/**
 * Single chat exchange detail endpoint
 *
 * Returns a full persisted query/response record (sources, stats, step breakdown)
 * for the history detail page when a sidebar item is selected. Scoped to the
 * signed-in user.
 */

import { NextResponse } from "next/server";

import { CHAT_DB_PATH } from "@/src/constants";
import { getChatExchange, openChatDb } from "@/src/db/chatDb";
import {
  exchangeDetailQuerySchema,
  exchangeIdParamSchema,
  parseSearchParams,
} from "@/src/api/analytics";
import { exchangeReadUserIds } from "@/src/auth/clientUserId";
import { requireSessionUserId } from "@/src/auth/requireSession";

type RouteContext = {
  params: Promise<{ id: string }>;
};

/**
 * `GET /api/analytics/queries/[id]`
 *
 * Path param (see {@link exchangeIdParamSchema}):
 * - `id` — numeric exchange id from the list endpoint
 *
 * Query params (see {@link exchangeDetailQuerySchema}):
 * - `clientUserId` — optional legacy browser UUID for pre-auth exchanges
 *
 * @param req - Incoming request; session provides identity
 * @param context - Route context; `params.id` is the exchange id
 * @returns JSON {@link ChatExchangeDetail}, 401/404, or 500 on failure
 */
export async function GET(req: Request, context: RouteContext) {
  try {
    const session = await requireSessionUserId();
    if (session.error) return session.error;

    const rawParams = await context.params;
    const { id } = exchangeIdParamSchema.parse(rawParams);
    const detailQuery = exchangeDetailQuerySchema.parse(
      parseSearchParams(new URL(req.url).searchParams),
    );
    const readUserIds = exchangeReadUserIds(
      session.userId,
      detailQuery.clientUserId,
    );

    const db = openChatDb(CHAT_DB_PATH);
    try {
      const exchange = await getChatExchange(db, id, readUserIds);
      if (!exchange) {
        return NextResponse.json(
          { error: `Exchange not found (id: ${id})` },
          { status: 404 },
        );
      }
      return NextResponse.json(exchange);
    } finally {
      await db.destroy();
    }
  } catch (error) {
    console.error("Error in /api/analytics/queries/[id]:", error);
    return NextResponse.json(
      { error: "Failed to load chat exchange" },
      { status: 500 },
    );
  }
}
