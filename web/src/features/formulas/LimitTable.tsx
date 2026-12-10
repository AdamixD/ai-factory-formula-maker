import { StatusBadge } from "@/components/blocks/data-table";
import { Button } from "@/components/ui/button";
import { type Deviation, deviationOf, deviationRequestRefusal, deviationState } from "@/domain/approval";
import { useFormat } from "@/components/blocks/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { thousandthsOf } from "@/domain/decimal";
import { isOpen, type VersionStatus } from "@/domain/formula";
import { type IngredientCheck, isFlagged as flaggedIn } from "@/domain/limit-check";
import { capitalised, KIND, MISSING, NOT_RESTRICTED, percentText } from "@/lib/limit-terms";
import { lapseText, NO_DEVIATION_FROM_LEGAL } from "@/lib/approval-terms";
import { DEVIATION_STATE, LIMIT_HINT, LIMIT_STATE, thousandthsText } from "./labels";
import type { DeviationActions } from "./useApproval";

// "Limity składników" under the total (US-04; FR-10, FR-29; spec FR-001…FR-005, research R7):
// one row per ingredient with its total, the limit and the state. A state is a labelled badge,
// never a colour alone (UX-TABLE-04); a draft and a submitted version add the approval hints,
// approved and superseded versions show the state alone.

export interface LimitTableProps {
  checks: readonly IngredientCheck[];
  state: VersionStatus;
  /** The version was approved with an accepted deviation (FR-15). */
  deviationAccepted: boolean;
  /** The ingredients that carry the compliance flag (`flaggedInci`). */
  flagged: ReadonlySet<string>;
  /** The version's deviations; with an open version they get their own column (US-05, FR-15). */
  deviations?: readonly Deviation[];
  /** The deviation actions the signed-in person may take. */
  deviationActions?: DeviationActions;
}

/** A range such as "5,0–5,5" kept on one line: a word joiner after each dash. */
const unbroken = (text: string) => text.replace(/[–-]/g, (dash) => `${dash}\u2060`);

function Hint({ children }: { children: string }) {
  return <span className="text-muted-foreground">{children}</span>;
}

function State({ check, state, deviationAccepted, flagged }: { check: IngredientCheck } & Omit<LimitTableProps, "checks">) {
  const format = useFormat();
  const open = isOpen({ versionStatusCode: state });
  const isFlagged = flaggedIn(flagged, check.inciName);
  const parts = [];
  if (check.exceeded) {
    const { limitKindCode: kind, excessSharePct } = check.exceeded;
    parts.push(
      <span key="exceeded" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge
          label={`${LIMIT_STATE.exceeded[kind]} o ${percentText(format, excessSharePct)}`}
          tone={kind === "legal" || isFlagged ? "destructive" : "warning"}
        />
        {isFlagged ? <StatusBadge label={capitalised(LIMIT_STATE.notCompliant)} tone="destructive" /> : null}
        {open ? <Hint>{LIMIT_HINT[kind]}</Hint> : kind === "internal" && deviationAccepted && !isFlagged ? <Hint>{LIMIT_HINT.deviation}</Hint> : null}
      </span>,
    );
  } else if (check.limit.appliedLimitStateCode === "number") {
    parts.push(<StatusBadge key="within" label={LIMIT_STATE.within} tone="success" />);
  }
  if (check.limitWarningCode) {
    const label = check.limitWarningCode === "missing" ? capitalised(MISSING) : (check.limit.conditions ?? []).map((t) => t.conditionDesc).join("; ");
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
  const { limit } = check;
  const shown =
    check.exceeded?.limitKindCode === "legal"
      ? { value: check.exceeded.maxSharePct, kind: "legal" as const }
      : limit.appliedLimitStateCode === "number" && limit.maxSharePct && limit.limitKindCode
        ? { value: limit.maxSharePct, kind: limit.limitKindCode }
        : null;
  if (shown) {
    return (
      <span className="flex flex-wrap items-center gap-x-2">
        <span className="tabular-nums">{percentText(format, shown.value)}</span>{" "}
        <span className="text-muted-foreground">{KIND[shown.kind].word}</span>
      </span>
    );
  }
  if (limit.appliedLimitStateCode === "text") {
    return (
      <span className="grid gap-1">
        {(limit.conditions ?? []).map((t) => (
          <span key={t.limitKindCode}>
            {unbroken(t.conditionDesc)} <span className="text-muted-foreground">{KIND[t.limitKindCode].word}</span>
          </span>
        ))}
      </span>
    );
  }
  return <span className="text-muted-foreground">–</span>;
}

/** The deviation under a row's state: its state with who and when, and the actions (US-05; spec Clarifications 2). */
function DeviationCell({ check, deviations, actions }: { check: IngredientCheck; deviations: readonly Deviation[]; actions: DeviationActions }) {
  const format = useFormat();
  const deviation = deviationOf(deviations, check.inciName);
  const state = deviation ? deviationState(deviation, thousandthsOf(check.ingredientTotalSharePct)) : null;
  const mayRequest = actions.request && deviationRequestRefusal(check, deviations) === null;
  const parts = [];
  if (deviation && state) {
    const detail =
      state === "pending" || state === "expired"
        ? `${deviation.requestedBy.userName}, ${format.date(deviation.requestTs, "medium")}`
        : state === "lapsed"
          ? lapseText(deviation.ingredientTotalSharePct)
          : `${deviation.decidedBy?.userName ?? ""}, ${deviation.decisionTs ? format.date(deviation.decisionTs, "medium") : ""}`;
    parts.push(
      <span key="state" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge {...DEVIATION_STATE[state]} />
        <Hint>{detail}</Hint>
      </span>,
    );
    if (state === "rejected" && deviation.decisionCommentDesc) parts.push(<span key="comment" className="whitespace-pre-line">{deviation.decisionCommentDesc}</span>);
    if (state === "pending" && actions.accept && actions.reject) {
      parts.push(
        <span key="decide" className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => actions.accept?.(deviation.inciName)} aria-label={`Przyjmij odstępstwo: ${check.inciName}`}>
            Przyjmij
          </Button>
          <Button size="sm" variant="outline" onClick={() => actions.reject?.(deviation.inciName)} aria-label={`Odrzuć odstępstwo: ${check.inciName}`}>
            Odrzuć
          </Button>
        </span>,
      );
    }
  } else if (check.exceeded?.limitKindCode === "legal") {
    parts.push(<Hint key="legal">{NO_DEVIATION_FROM_LEGAL}</Hint>);
  }
  if (mayRequest) {
    parts.push(
      <span key="request">
        <Button size="sm" variant="outline" onClick={() => actions.request?.(check)} aria-label={`Poproś o odstępstwo: ${check.inciName}`}>
          Poproś o odstępstwo
        </Button>
      </span>,
    );
  }
  if (parts.length === 0) return null;
  return <span className="grid gap-1">{parts}</span>;
}

export function LimitTable({ checks, deviations = [], deviationActions, ...props }: LimitTableProps) {
  const format = useFormat();
  // The deviation of a row sits under its state, so the table keeps its width (no horizontal scroll).
  // A variant not selected keeps its deviations to read: an expired request shows why it was never decided (US-06, BR-25).
  const open = isOpen({ versionStatusCode: props.state }) || props.state === "not_selected";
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
          <TableRow key={check.ingredientId}>
            <TableCell className="font-medium whitespace-normal">{check.inciName}</TableCell>
            <TableCell className="text-right tabular-nums">{thousandthsText(format, thousandthsOf(check.ingredientTotalSharePct))}</TableCell>
            <TableCell className="whitespace-normal">
              <LimitCell check={check} />
            </TableCell>
            <TableCell className="whitespace-normal">
              <span className="grid gap-2">
                <State check={check} {...props} />
                {open ? <DeviationCell check={check} deviations={deviations} actions={deviationActions ?? {}} /> : null}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
