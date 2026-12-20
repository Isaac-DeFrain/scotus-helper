"use client";

import { useCallback, useEffect, useState } from "react";

import { useFetchHistory } from "./HistorySidebar";
import type { AnalyticsSummary, ExchangeSummary } from "@/src/chat/analytics";

/** Loads sidebar history for the signed-in user (session cookie). */
export function useHistoryBrowse() {
  const [historyItems, setHistoryItems] = useState<ExchangeSummary[]>([]);
  const [legacyHistoryItems, setLegacyHistoryItems] = useState<
    ExchangeSummary[]
  >([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);

  const onHistoryLoaded = useCallback(
    (data: {
      items: ExchangeSummary[];
      legacyItems: ExchangeSummary[];
      summary: AnalyticsSummary;
    }) => {
      setHistoryItems(data.items);
      setLegacyHistoryItems(data.legacyItems);
      setSummary(data.summary);
    },
    [],
  );

  const refreshHistory = useFetchHistory(onHistoryLoaded);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  return {
    historyItems,
    legacyHistoryItems,
    summary,
    refreshHistory,
  };
}
