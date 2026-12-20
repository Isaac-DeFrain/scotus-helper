/**
 * Collapsible left query-history sidebar: list of past exchanges, aggregate
 * stats, and helpers for loading, scrolling to, and stashing list-item DOM refs.
 */

"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";

import { StatsBreakdown } from "./StatsBreakdown";
import styles from "../page.module.css";
import {
  formatExchangeTimestamp,
  stripMarkdownForPreview,
  truncateText,
  type AnalyticsSummary,
  type ExchangeSummary,
} from "@/src/chat/analytics";
import { withClientUserIdQuery } from "@/src/auth/clientUserId";
import { formatCost, formatDuration } from "@/src/queryCost";

type HistorySidebarProps = {
  items: ExchangeSummary[];
  legacyItems: ExchangeSummary[];
  summary: AnalyticsSummary | null;
  activeExchangeId: number | null;
  isOpen: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  itemRefs: React.RefObject<Map<number, HTMLAnchorElement>>;
};

/** Status chip for the list; successful exchanges show no label. */
function statusLabel(status: ExchangeSummary["status"]): string | null {
  if (status === "success") return null;
  if (status === "error") return "Error";
  return "Interrupted";
}

type HistoryExchangeListProps = {
  items: ExchangeSummary[];
  activeExchangeId: number | null;
  onNavigate?: () => void;
  itemRefs: React.RefObject<Map<number, HTMLAnchorElement>>;
};

/** Renders history rows as links with previews and per-item stats. */
function HistoryExchangeList({
  items,
  activeExchangeId,
  onNavigate,
  itemRefs,
}: HistoryExchangeListProps) {
  return items.map((item) => {
    const status = statusLabel(item.status);
    const previewResponse = truncateText(
      stripMarkdownForPreview(item.responseContent),
      120,
    );

    return (
      <Link
        key={item.id}
        href={`/history/${item.id}`}
        ref={(node) => {
          if (node) itemRefs.current.set(item.id, node);
          else itemRefs.current.delete(item.id);
        }}
        onClick={onNavigate}
        className={[
          styles.historyItem,
          activeExchangeId === item.id ? styles.historyItemSelected : "",
        ].join(" ")}
        aria-current={activeExchangeId === item.id ? "page" : undefined}
      >
        <span className={styles.historyItemMeta}>
          <span>{formatExchangeTimestamp(item.createdAt)}</span>
          {status && <span className={styles.historyStatus}>{status}</span>}
        </span>
        <span className={styles.historyQuery}>
          {truncateText(item.queryContent, 80)}
        </span>
        {previewResponse && (
          <span className={styles.historyResponse}>{previewResponse}</span>
        )}
        <span className={styles.historyItemStats}>
          <StatsBreakdown
            label="Response time by step"
            summary={formatDuration(item.durationMs)}
            metric="duration"
            breakdown={item.stepBreakdown}
          />
          <span aria-hidden="true"> · </span>
          <StatsBreakdown
            label="Estimated API cost by step"
            summary={formatCost(item.costUsd)}
            metric="cost"
            breakdown={item.stepBreakdown}
          />
        </span>
      </Link>
    );
  });
}

/**
 * Renders the history toggle and left aside: aggregate summary, then each
 * exchange as a link with query/response previews and per-item stats.
 */
export function HistorySidebar({
  items,
  legacyItems,
  summary,
  activeExchangeId,
  isOpen,
  onToggle,
  onNavigate,
  itemRefs,
}: HistorySidebarProps) {
  const hasLegacy = legacyItems.length > 0;
  const isEmpty = items.length === 0 && !hasLegacy;
  return (
    <div className={styles.historyColumn}>
      {!isOpen && (
        <button
          type="button"
          className={styles.historyToggle}
          onClick={onToggle}
          aria-expanded={false}
          aria-controls="history-sidebar"
        >
          Chat History
        </button>
      )}

      <aside
        id="history-sidebar"
        className={[
          styles.historySidebar,
          isOpen ? styles.historySidebarOpen : "",
        ].join(" ")}
        aria-label="Query history"
        aria-hidden={!isOpen}
      >
        <div className={styles.historyHeader}>
          <div className={styles.historyHeaderRow}>
            <h2 className={styles.historyTitle}>Chat History</h2>
            <button
              type="button"
              className={styles.historyCollapse}
              onClick={onToggle}
              aria-expanded={true}
              aria-controls="history-sidebar"
              aria-label="Collapse history"
            >
              Hide
            </button>
          </div>
          {summary && (
            <div className={styles.historySummary}>
              {summary.queryCount} queries ·{" "}
              <StatsBreakdown
                label="Total response time by step"
                summary={formatDuration(summary.totalDurationMs)}
                metric="duration"
                breakdown={summary.stepBreakdown}
              />
              {" · "}
              <StatsBreakdown
                label="Total estimated API cost by step"
                summary={formatCost(summary.totalCostUsd)}
                metric="cost"
                breakdown={summary.stepBreakdown}
              />
            </div>
          )}
          {hasLegacy && (
            <p className={styles.historyLegacyNote}>
              {legacyItems.length} earlier{" "}
              {legacyItems.length === 1 ? "query" : "queries"} on this device
              (before sign-in)
            </p>
          )}
        </div>

        <div className={styles.historyList}>
          {isEmpty ? (
            <p className={styles.historyEmpty}>No queries yet.</p>
          ) : (
            <>
              {hasLegacy && (
                <>
                  <p className={styles.historySectionLabel}>
                    Earlier on this device
                  </p>
                  <HistoryExchangeList
                    items={legacyItems}
                    activeExchangeId={activeExchangeId}
                    onNavigate={onNavigate}
                    itemRefs={itemRefs}
                  />
                </>
              )}
              {hasLegacy && items.length > 0 && (
                <p className={styles.historySectionLabel}>Signed in</p>
              )}
              <HistoryExchangeList
                items={items}
                activeExchangeId={activeExchangeId}
                onNavigate={onNavigate}
                itemRefs={itemRefs}
              />
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

/** Scrolls the active history row into view when the selected exchange changes. */
export function useHistorySidebarScroll(
  activeExchangeId: number | null,
  itemRefs: React.RefObject<Map<number, HTMLAnchorElement>>,
): void {
  useEffect(() => {
    if (activeExchangeId === null) return;
    itemRefs.current.get(activeExchangeId)?.scrollIntoView({
      block: "nearest",
    });
  }, [itemRefs, activeExchangeId]);
}

/** Fetches the latest query list and aggregate summary for the signed-in user. */
export async function fetchHistoryData(): Promise<{
  items: ExchangeSummary[];
  legacyItems: ExchangeSummary[];
  summary: AnalyticsSummary;
}> {
  const params = new URLSearchParams({ limit: "50" });
  const [queriesRes, summaryRes] = await Promise.all([
    fetch(withClientUserIdQuery(`/api/analytics/queries?${params}`)),
    fetch("/api/analytics/summary"),
  ]);

  if (!queriesRes.ok || !summaryRes.ok) {
    throw new Error("Failed to load history");
  }

  const queries = (await queriesRes.json()) as {
    items: ExchangeSummary[];
    legacyItems?: ExchangeSummary[];
  };
  const summary = (await summaryRes.json()) as AnalyticsSummary;

  return {
    items: queries.items,
    legacyItems: queries.legacyItems ?? [],
    summary,
  };
}

/**
 * Stable callback that reloads sidebar history and pushes results through
 * `onLoaded`. Errors are logged; callers keep the previous list.
 */
export function useFetchHistory(
  onLoaded: (data: {
    items: ExchangeSummary[];
    legacyItems: ExchangeSummary[];
    summary: AnalyticsSummary;
  }) => void,
): () => Promise<void> {
  return useCallback(async () => {
    try {
      const data = await fetchHistoryData();
      onLoaded(data);
    } catch (error) {
      console.error("Failed to refresh history:", error);
    }
  }, [onLoaded]);
}

/** Mutable map from exchange id → list-item `<a>` for scroll-into-view. */
export function useHistoryItemRefs(): React.RefObject<
  Map<number, HTMLAnchorElement>
> {
  return useRef<Map<number, HTMLAnchorElement>>(new Map());
}
