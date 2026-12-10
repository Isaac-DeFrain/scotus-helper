/**
 * LangSmith trace loading for analytics
 *
 * Read-side companion to {@link ./langsmithTracing.ts}: that module *writes*
 * traces during `/api/chat`; this one *reads* them back for the exchange detail
 * page and `/api/analytics/queries/[id]/trace`.
 *
 * Flow:
 * 1. `fetchLangSmithTrace(traceId)` loads the root run plus all child runs.
 * 2. `runToNode` maps LangSmith's `Run` schema into our `TraceRunNode` tree.
 * 3. `buildStepRunUrls` walks descendants and links each pipeline step to its
 *    LangSmith UI URL (via metadata written by {@link langsmithCallOptions}).
 *
 * Requires `LANGSMITH_API_KEY` and `LANGSMITH_PROJECT_ID`. When either is missing
 * or the trace cannot be loaded, callers receive `null` trace data and a human-readable reason.
 */

import { Client } from "langsmith/client";
import type { Run, RunSelectField } from "langsmith/resources/runs/runs";

import type { LangSmithTraceResult, TraceRunNode } from "../chat/analytics";
import type { QueryStep } from "../queryCost";

/** Re-exported for API routes and UI components that consume trace payloads. */
export type { LangSmithTraceResult, TraceRunNode };

/** v2 runs are flat; we attach nested `child_runs` after `traces.listRuns`. */
export type RunWithChildren = Run & { child_runs?: RunWithChildren[] };

const TRACE_RUN_SELECTS: RunSelectField[] = [
  "ID",
  "NAME",
  "RUN_TYPE",
  "STATUS",
  "START_TIME",
  "END_TIME",
  "TRACE_ID",
  "PROJECT_ID",
  "PARENT_RUN_IDS",
  "EXTRA",
  "INPUTS",
  "OUTPUTS",
  "TOTAL_TOKENS",
  "PROMPT_TOKENS",
  "COMPLETION_TOKENS",
  "ERROR",
];

/** Pipeline steps that may appear as LangSmith child runs under a chat trace. */
const QUERY_STEPS: QueryStep[] = [
  "selector",
  "embedding",
  "sql",
  "summary",
  "rerank",
  "chat",
];

function isQueryStep(value: string): value is QueryStep {
  return QUERY_STEPS.includes(value as QueryStep);
}

function unavailable(reason: string): LangSmithTraceResult {
  return {
    trace: null,
    traceUrl: null,
    stepRunUrls: {},
    unavailableReason: reason,
  };
}

function langSmithProjectId(): string | null {
  const projectId = process.env.LANGSMITH_PROJECT_ID?.trim();
  return projectId || null;
}

/**
 * Groups flat v2 trace runs into a nested tree keyed by `parent_run_ids`.
 *
 * The immediate parent is the last entry in `parent_run_ids` (root-first order).
 */
export function buildRunTree(
  flatRuns: Run[],
  rootId: string,
): RunWithChildren | null {
  const byId = new Map<string, RunWithChildren>();
  for (const run of flatRuns) {
    if (!run.id) continue;
    byId.set(run.id, { ...run, child_runs: [] });
  }

  const byParent = new Map<string, RunWithChildren[]>();
  for (const run of byId.values()) {
    const ancestors = run.parent_run_ids ?? [];
    if (ancestors.length === 0) continue;
    const parentId = ancestors[ancestors.length - 1]!;
    const siblings = byParent.get(parentId) ?? [];
    siblings.push(run);
    byParent.set(parentId, siblings);
  }

  const root = byId.get(rootId);
  if (!root) return null;

  const attachChildren = (node: RunWithChildren) => {
    node.child_runs = byParent.get(node.id!) ?? [];
    for (const child of node.child_runs) {
      attachChildren(child);
    }
  };
  attachChildren(root);

  return root;
}

/**
 * Normalizes LangSmith timestamps to ISO strings for JSON responses.
 *
 * LangSmith may return epoch ms (number) or an ISO string depending on SDK version.
 */
function formatRunTime(value: number | string | undefined): string | null {
  if (value === undefined) return null;
  if (typeof value === "string") return value;
  return new Date(value).toISOString();
}

/** Wall-clock duration between run start and end, or null when either is missing. */
function runLatencyMs(run: Run): number | null {
  const { start_time: start, end_time: end } = run;
  if (start == null || end == null) return null;

  const startMs = typeof start === "number" ? start : Date.parse(start);
  const endMs = typeof end === "number" ? end : Date.parse(end);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;

  return Math.max(0, Math.round(endMs - startMs));
}

/**
 * Recursively maps a LangSmith `Run` into our analytics-friendly tree shape.
 *
 * Child runs are included so the UI can expand the full pipeline hierarchy
 * (root chain → selector/sql/chat LLM runs, etc.).
 */
function runToNode(run: RunWithChildren): TraceRunNode {
  return {
    id: run.id ?? "",
    traceId: run.trace_id ?? run.id ?? "",
    name: run.name ?? "",
    runType: run.run_type ?? "unknown",
    status: run.status ?? "unknown",
    startTime: formatRunTime(run.start_time),
    endTime: formatRunTime(run.end_time),
    latencyMs: runLatencyMs(run),
    totalTokens: run.total_tokens ?? null,
    promptTokens: run.prompt_tokens ?? null,
    completionTokens: run.completion_tokens ?? null,
    error: run.error ?? null,
    inputs: run.inputs,
    outputs: run.outputs,
    childRuns: (run.child_runs ?? []).map(runToNode),
  };
}

/**
 * Resolves which pipeline step a LangSmith run belongs to.
 *
 * Lookup order:
 * 1. `extra.metadata.step` — set by {@link langsmithCallOptions} on wrapped OpenAI calls.
 * 2. `run.name` — fallback when the run was named directly after the step.
 *
 * Returns null for framework runs (e.g. bare `ChatOpenAI`) that are not tagged.
 */
export function stepFromRun(run: Run): QueryStep | null {
  const metadata = run.extra?.metadata;
  if (metadata && typeof metadata === "object" && "step" in metadata) {
    const step = metadata.step;
    if (typeof step === "string" && isQueryStep(step)) return step;
  }

  const name = run.name;
  if (name && isQueryStep(name)) return name;
  return null;
}

/** Depth-first walk over a run tree, visiting every node including the root. */
function walkRuns(
  run: RunWithChildren,
  visitor: (run: RunWithChildren) => void,
): void {
  visitor(run);
  for (const child of run.child_runs ?? []) {
    walkRuns(child, visitor);
  }
}

function rfc3339StartTime(value: Run["start_time"]): string | undefined {
  if (value == null) return undefined;
  if (typeof value === "string") return value;
  return new Date(value).toISOString();
}

async function runUiUrl(
  client: Client,
  run: Run,
  projectId: string,
  defaultTraceId: string,
): Promise<string | null> {
  if (!run.id) return null;
  const response = await client.runs.getURL(run.id, {
    project_id: projectId,
    trace_id: run.trace_id ?? defaultTraceId,
    start_time: rfc3339StartTime(run.start_time),
  });
  return response.url ?? null;
}

/**
 * Builds LangSmith UI links for each pipeline step in a trace.
 *
 * Skips the root run (the outer `chat` chain) and only indexes descendants.
 * A step may map to multiple URLs when it ran more than once (e.g. summary
 * batches or retried LLM calls).
 */
async function buildStepRunUrls(
  client: Client,
  root: RunWithChildren,
  projectId: string,
  traceId: string,
): Promise<Partial<Record<QueryStep, string[]>>> {
  const runs: RunWithChildren[] = [];
  walkRuns(root, (run) => {
    if (run.id !== root.id) runs.push(run);
  });

  const stepRunUrls: Partial<Record<QueryStep, string[]>> = {};
  for (const run of runs) {
    const step = stepFromRun(run);
    if (!step) continue;

    try {
      const url = await runUiUrl(client, run, projectId, traceId);
      if (!url) continue;
      const urls = stepRunUrls[step] ?? [];
      urls.push(url);
      stepRunUrls[step] = urls;
    } catch (error) {
      // One bad URL must not fail the entire trace response.
      console.error(`Failed to build LangSmith URL for ${step} run:`, error);
    }
  }

  return stepRunUrls;
}

/**
 * Loads a trace tree from LangSmith by root trace id.
 *
 * The id is the value stored on `chat_queries.langsmith_trace_id` and sent in
 * `X-LangSmith-Trace-Id` during streaming. Never throws — failures are
 * returned as `unavailableReason` so the analytics API can respond with 200.
 *
 * @param traceId - Root trace id from a completed chat exchange
 * @returns Trace tree, UI URLs, and an optional unavailable reason
 */
export async function fetchLangSmithTrace(
  traceId: string,
): Promise<LangSmithTraceResult> {
  if (!process.env.LANGSMITH_API_KEY?.trim()) {
    return unavailable("LangSmith API key is not configured.");
  }

  const projectId = langSmithProjectId();
  if (!projectId) {
    return unavailable(
      "LANGSMITH_PROJECT_ID is not configured (required for trace loading).",
    );
  }

  try {
    const client = new Client();
    const listResponse = await client.traces.listRuns(traceId, {
      project_id: projectId,
      selects: TRACE_RUN_SELECTS,
    });

    const flatRuns = [...(listResponse.items ?? [])];
    const hasRoot = flatRuns.some((run) => run.id === traceId);
    if (!hasRoot) {
      const rootRun = await client.runs.retrieve(traceId, {
        project_id: projectId,
        selects: TRACE_RUN_SELECTS,
      });
      if (rootRun.id) flatRuns.push(rootRun);
    }

    const root = buildRunTree(flatRuns, traceId);
    if (!root?.id) {
      return unavailable("Trace could not be loaded from LangSmith.");
    }

    const traceUrl = await runUiUrl(client, root, projectId, traceId);
    const stepRunUrls = await buildStepRunUrls(
      client,
      root,
      projectId,
      traceId,
    );

    return {
      trace: runToNode(root),
      traceUrl,
      stepRunUrls,
      unavailableReason: null,
    };
  } catch (error) {
    console.error("Failed to fetch LangSmith trace:", error);
    return unavailable("Trace could not be loaded from LangSmith.");
  }
}
