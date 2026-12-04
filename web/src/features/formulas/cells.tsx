import { StatusBadge } from "@/components/blocks/data-table";
import type { FormulaRow } from "./columns";
import { NOT_COMPLIANT, VERSION_STATE, WORK_STATUS } from "./labels";

// The cells of the two version columns of the formula list: the version number and its state; and
// the badge of a deviation request waiting for the head of R&D next to the version in progress
// (US-05, spec FR-013).

const none = <span className="text-muted-foreground">–</span>;

export function Current({ row }: { row: FormulaRow }) {
  const current = row.summary.current;
  if (!current) return none;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="tabular-nums">v{current.version}</span>
      <StatusBadge {...VERSION_STATE.approved} />
      {current.notCompliant ? <StatusBadge label={NOT_COMPLIANT} tone="destructive" /> : null}
    </span>
  );
}

export function Work({ row }: { row: FormulaRow }) {
  const work = row.summary.inProgress;
  if (!work) return none;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="tabular-nums">v{work.version}</span>
      <StatusBadge {...VERSION_STATE[work.state]} />
      {row.work === "deviation" ? <StatusBadge {...WORK_STATUS.deviation} /> : null}
    </span>
  );
}
