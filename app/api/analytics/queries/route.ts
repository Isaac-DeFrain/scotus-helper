/**
 * Paginated chat-exchange list endpoint
 *
 * Returns persisted query/response pairs with cost and duration metadata.
 * Used by the history sidebar to browse past exchanges. Session rows are always
 * returned; optional `clientUserId` adds legacy pre-auth browser history.
 */

import { NextResponse } from "next/server";

import { CHAT_DB_PATH } from "@/src/constants";
import { listChatExchanges, openChatDb } from "@/src/db/chatDb";
import {
  listExchangesQuerySchema,
  parseSearchParams,
} from "@/src/api/analytics";
import { normalizeClientUserId } from "@/src/auth/clientUserId";
import { requireSessionUserId } from "@/src/auth/requireSession";

/**
 * `GET /api/analytics/queries`
 *
 * Query params (see {@link listExchangesQuerySchema}):
 * - `since`, `until` — optional Unix-epoch-second bounds on `created_at`
 * - `limit` — page size (1–200, default 50)
 * - `offset` — number of rows to skip (default 0)
 * - `clientUserId` — optional legacy browser UUID (`scotus-helper-user-id`)
 *
 * @param req - Incoming request with optional filter and pagination params
 * @returns JSON {@link ListExchangesResult}, 401 if unauthenticated, or 500 on failure
 */
export async function GET(req: Request) {
  try {
    const session = await requireSessionUserId();
    if (session.error) return session.error;

    const params = parseSearchParams(new URL(req.url).searchParams);
    const { clientUserId, ...listOptions } =
      listExchangesQuerySchema.parse(params);
    const legacyId = normalizeClientUserId(clientUserId);

    const db = openChatDb(CHAT_DB_PATH);
    try {
      const sessionResult = await listChatExchanges(db, {
        ...listOptions,
        userId: session.userId,
      });

      if (!legacyId || legacyId === session.userId) {
        return NextResponse.json(sessionResult);
      }

      const legacyResult = await listChatExchanges(db, {
        ...listOptions,
        userId: legacyId,
      });

      return NextResponse.json({
        ...sessionResult,
        legacyItems: legacyResult.items,
        legacyTotal: legacyResult.total,
      });
    } finally {
      await db.destroy();
    }
  } catch (error) {
    console.error("Error in /api/analytics/queries:", error);
    return NextResponse.json(
      { error: "Failed to load chat exchanges" },
      { status: 500 },
    );
  }
}
