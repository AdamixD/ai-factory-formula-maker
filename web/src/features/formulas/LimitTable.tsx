import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fromThousandths } from "@/domain/composition";
import type { VersionState } from "@/domain/formula";
import { type IngredientCheck, isFlagged as flaggedIn } from "@/domain/limit-check";
import { capitalised, KIND, MISSING, NOT_RESTRICTED, percentText } from "@/lib/limit-terms";
import { LIMIT_HINT, LIMIT_STATE, shareText } from "./labels";

// "Limity składników" under the total (US-04; FR-10, FR-29; spec FR-001…FR-005, research R7):
// one row per ingredient with its total, the limit and the state. A state is a labelled badge,
// never a colour alone (UX-TABLE-04); a draft and a submitted version add the approval hints,
// approved and superseded versions show the state alone.

export interface LimitTableProps {
  checks: readonly IngredientCheck[];
  state: VersionState;
  /** The version was approved with an accepted deviation (FR-15). */
  deviationAccepted: boolean;
  /** The ingredients that carry the compliance flag (`flaggedInci`). */
  flagged: ReadonlySet<string>;
}

/** A range such as "5,0–5,5" kept on one line: a word joiner after each dash. */
const unbroken = (text: string) => text.replace(/[–-]/g, (dash) => `${dash}\u2060`);

function Hint({ children }: { children: string }) {
  return <span className="text-muted-foreground">{children}</span>;
}

function State({ check, state, deviationAccepted, flagged }: { check: IngredientCheck } & Omit<LimitTableProps, "checks">) {
  const format = useFormat();
  const open = state === "draft" || state === "submitted";
  const isFlagged = flaggedIn(flagged, check.inci);
  const parts = [];
  if (check.exceeded) {
    const { kind, excess } = check.exceeded;
    parts.push(
      <span key="exceeded" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge
          label={`${LIMIT_STATE.exceeded[kind]} o ${percentText(format, fromThousandths(excess))}`}
          tone={kind === "legal" || isFlagged ? "destructive" : "warning"}
        />
        {isFlagged ? <StatusBadge label={capitalised(LIMIT_STATE.notCompliant)} tone="destructive" /> : null}
        {open ? <Hint>{LIMIT_HINT[kind]}</Hint> : kind === "internal" && deviationAccepted && !isFlagged ? <Hint>{LIMIT_HINT.deviation}</Hint> : null}
      </span>,
    );
  } else if (check.limit.state === "number") {
    parts.push(<StatusBadge key="within" label={LIMIT_STATE.within} tone="success" />);
  }
  if (check.warning) {
    const label = check.warning.kind === "missing" ? capitalised(MISSING) : check.warning.texts.map((t) => t.text).join("; ");
    parts.push(
      <span key="warning" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge label={label} tone="warning" />
        {open ? <Hint>{LIMIT_HINT.warning}</Hint> : null}
      </span>,
    );
  }
  if (parts.length === 0) parts.push(<StatusBadge key="free" label={capitalised(NOT_RESTRICTED)} tone="neutral" />);
  return <span className="grid gap-1">{parts}</span>;
}

/**
 * The limit a row names: the legal one when it is exceeded (spec Clarifications), otherwise the
 * number that applies or the text conditions, each with its kind; "–" for a missing or a not
 * restricted limit, whose term is the row's state.
 */
function LimitCell({ check }: { check: IngredientCheck }) {
  const format = useFormat();
  const shown = check.exceeded?.kind === "legal" ? { value: fromThousandths(check.exceeded.value), kind: "legal" as const } : check.limit.state === "number" ? check.limit : null;
  if (shown) {
    return (
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="tabular-nums">{percentText(format, shown.value)}</span>{" "}
        <span className="text-muted-foreground">{KIND[shown.kind].word}</span>
      </span>
    );
  }
  if (check.limit.state === "text") {
    return (
      <span className="grid gap-1">
        {check.limit.texts.map((t) => (
          <span key={t.kind}>
            {unbroken(t.text)} <span className="text-muted-foreground">{KIND[t.kind].word}</span>
          </span>
        ))}
      </span>
    );
  }
  return <span className="text-muted-foreground">–</span>;
}

export function LimitTable({ checks, ...props }: LimitTableProps) {
  const format = useFormat();
  if (checks.length === 0) return <p className="text-muted-foreground">Skład nie ma jeszcze składników do sprawdzenia.</p>;
  return (
    <Table aria-label="Limity składników">
      <TableHeader>
        <TableRow>
          <TableHead>Składnik (INCI)</TableHead>
          <TableHead className="text-right">Suma % w/w</TableHead>
          <TableHead>Limit</TableHead>
          <TableHead>Stan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {checks.map((check) => (
          <TableRow key={check.inci}>
            <TableCell className="font-medium whitespace-normal">{check.inci}</TableCell>
            <TableCell className="text-right tabular-nums">{shareText(format, fromThousandths(check.total))}</TableCell>
            <TableCell className="whitespace-normal">
              <LimitCell check={check} />
            </TableCell>
            <TableCell className="whitespace-normal">
              <State check={check} {...props} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
