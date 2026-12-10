import type { Run } from "langsmith/resources/runs/runs";

import { buildRunTree, stepFromRun } from "./langsmithTrace";

function run(partial: Partial<Run> & { id: string }): Run {
  return {
    ...partial,
    id: partial.id,
  };
}

describe("buildRunTree", () => {
  it("nests runs by immediate parent from parent_run_ids", () => {
    const root = run({ id: "root", parent_run_ids: [] });
    const child = run({ id: "child", parent_run_ids: ["root"] });
    const grandchild = run({
      id: "grandchild",
      parent_run_ids: ["root", "child"],
    });

    const tree = buildRunTree([root, child, grandchild], "root");
    expect(tree?.id).toBe("root");
    expect(tree?.child_runs?.map((r) => r.id)).toEqual(["child"]);
    expect(tree?.child_runs?.[0]?.child_runs?.map((r) => r.id)).toEqual([
      "grandchild",
    ]);
  });

  it("returns null when the root id is missing from the flat list", () => {
    expect(buildRunTree([run({ id: "other" })], "root")).toBeNull();
  });
});

describe("stepFromRun", () => {
  it("reads the pipeline step from run metadata", () => {
    expect(
      stepFromRun(
        run({
          id: "1",
          name: "ChatOpenAI",
          extra: { metadata: { step: "selector", queryId: 42 } },
        }),
      ),
    ).toBe("selector");
  });

  it("falls back to the run name when it matches a pipeline step", () => {
    expect(
      stepFromRun(
        run({
          id: "2",
          name: "sql",
        }),
      ),
    ).toBe("sql");
  });

  it("returns null for unrelated runs", () => {
    expect(
      stepFromRun(
        run({
          id: "3",
          name: "ChatOpenAI",
        }),
      ),
    ).toBeNull();
  });
});
