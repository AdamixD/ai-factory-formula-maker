import { StatusBadge } from "@/components/blocks/data-table";
import type { FormulaRow } from "./columns";
import { NOT_COMPLIANT, VERSION_STATE, variantsText, WORK_STATUS } from "./labels";

// The cells of the two version columns of the formula list: the version number and its state; and
// the badge of a deviation request waiting for the head of R&D next to the version in progress
// (US-05, spec FR-013).

const none = <span className="text-muted-foreground">–</span>;

export function Current({ row }: { row: FormulaRow }) {
  const current = row.summary.current;
  if (!current) return none;
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="tabular-nums">v{current.versionSeqNum}</span>
      <StatusBadge {...VERSION_STATE.approved} />
      {current.notCompliantFlag ? <StatusBadge label={NOT_COMPLIANT} tone="destructive" /> : null}
    </span>
  );
}

/** One variant: "v2 A" and its state; several: "v3: 2 warianty" and the furthest state (US-06, Clarification 6). */
export function Work({ row }: { row: FormulaRow }) {
  const work = row.summary.inProgress;
  if (!work) return none;
  return (
    // The list keeps to the page width: with several variants the state goes below the count,
    // as the authors of those variants go below each other (US-06, review R1-18).
    <span className="flex flex-wrap items-center gap-2">
      <span className="tabular-nums">{work.count > 1 ? `v${work.versionSeqNum}: ${variantsText(work.count)}` : `v${work.versionSeqNum}${work.variantLetterCode ? ` ${work.variantLetterCode}` : ""}`}</span>
      <StatusBadge {...VERSION_STATE[work.versionStatusCode]} />
      {work.workStates.includes("deviation") ? <StatusBadge {...WORK_STATUS.deviation} /> : null}
    </span>
  );
}
