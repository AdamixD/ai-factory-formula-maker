import { StatusBadge } from "@/components/blocks/data-table";
import { Button } from "@/components/ui/button";
import { type Deviation, deviationOf, deviationRequestRefusal, deviationState } from "@/domain/approval";
import { useFormat } from "@/components/blocks/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fromThousandths } from "@/domain/composition";
import type { VersionState } from "@/domain/formula";
import { type IngredientCheck, isFlagged as flaggedIn } from "@/domain/limit-check";
import { capitalised, KIND, MISSING, NOT_RESTRICTED, percentText } from "@/lib/limit-terms";
import { lapseText, NO_DEVIATION_FROM_LEGAL } from "@/lib/approval-terms";
import { DEVIATION_STATE, LIMIT_HINT, LIMIT_STATE, shareText } from "./labels";
import type { DeviationActions } from "./useApproval";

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

/** The deviation under a row's state: its state with who and when, and the actions (US-05; spec Clarifications 2). */
function DeviationCell({ check, deviations, actions }: { check: IngredientCheck; deviations: readonly Deviation[]; actions: DeviationActions }) {
  const format = useFormat();
  const deviation = deviationOf(deviations, check.inci);
  const state = deviation ? deviationState(deviation, check.total) : null;
  const mayRequest = actions.request && deviationRequestRefusal(check, deviations) === null;
  const parts = [];
  if (deviation && state) {
    const detail =
      state === "pending" || state === "expired"
        ? `${deviation.requestedBy.name}, ${format.date(deviation.requestedAt, "medium")}`
        : state === "lapsed"
          ? lapseText(deviation.total)
          : `${deviation.decision?.by.name ?? ""}, ${deviation.decision ? format.date(deviation.decision.at, "medium") : ""}`;
    parts.push(
      <span key="state" className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <StatusBadge {...DEVIATION_STATE[state]} />
        <Hint>{detail}</Hint>
      </span>,
    );
    if (state === "rejected" && deviation.decision?.comment) parts.push(<span key="comment" className="whitespace-pre-line">{deviation.decision.comment}</span>);
    if (state === "pending" && actions.accept && actions.reject) {
      parts.push(
        <span key="decide" className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => actions.accept?.(deviation.inci)} aria-label={`Przyjmij odstępstwo: ${check.inci}`}>
            Przyjmij
          </Button>
          <Button size="sm" variant="outline" onClick={() => actions.reject?.(deviation.inci)} aria-label={`Odrzuć odstępstwo: ${check.inci}`}>
            Odrzuć
          </Button>
        </span>,
      );
    }
  } else if (check.exceeded?.kind === "legal") {
    parts.push(<Hint key="legal">{NO_DEVIATION_FROM_LEGAL}</Hint>);
  }
  if (mayRequest) {
    parts.push(
      <span key="request">
        <Button size="sm" variant="outline" onClick={() => actions.request?.(check)} aria-label={`Poproś o odstępstwo: ${check.inci}`}>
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
  const open = props.state === "draft" || props.state === "submitted" || props.state === "not_selected";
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
