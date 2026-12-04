import { useFormat } from "@/components/blocks/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ApprovalEvent } from "@/domain/approval";
import { fromThousandths } from "@/domain/composition";
import { type Formula, type FormulaVersion, variantNote, versionName } from "@/domain/formula";
import { percentText } from "@/lib/limit-terms";
import { EVENT_LABEL, selectedName, sourceName } from "./labels";

// The approval history of the chosen version, oldest first (US-05; spec FR-012; NFR-02): every
// submission, withdrawal, return with its comment, deviation request and decision, and the
// approval with the warnings it acknowledged; a variant's start, its closure as not selected and the
// expiry of its pending deviation requests then (US-06, specs/029-parallel-variants research R3); a
// take-over, a discard and the start of a copy (US-09, specs/034-copy-take-over-discard research R3).

function Details({ event, formula }: { event: ApprovalEvent; formula: Formula }) {
  const format = useFormat();
  switch (event.type) {
    case "returned":
      return <span className="whitespace-pre-line">{event.comment}</span>;
    case "deviation-requested":
      return (
        <span className="grid">
          <span>
            {event.inci} <span className="tabular-nums">{percentText(format, fromThousandths(event.total))}</span>
          </span>
          <span className="whitespace-pre-line text-muted-foreground">{event.justification}</span>
        </span>
      );
    case "deviation-accepted":
      return (
        <span>
          {event.inci} <span className="tabular-nums">{percentText(format, fromThousandths(event.total))}</span>
        </span>
      );
    case "deviation-rejected":
      return (
        <span className="grid">
          <span>{event.inci}</span>
          <span className="whitespace-pre-line text-muted-foreground">{event.comment}</span>
        </span>
      );
    case "created":
      return <span>z {sourceName(event.from, formula)}</span>;
    case "not-selected":
      return <span>zatwierdzono {selectedName(event.selected)}</span>;
    case "deviation-expired":
      return <span>{event.inci} – wariant niewybrany</span>;
    // Names are never declined (US-09 research R4): the person follows a colon.
    case "taken-over":
      return <span>poprzedni autor: {event.from.name}</span>;
    case "copied":
      return (
        <span>
          z {event.formula} {event.version}
        </span>
      );
    case "approved":
      return event.acknowledged.length > 0 ? <span>Potwierdzone ostrzeżenia: {event.acknowledged.join(", ")}</span> : <span className="text-muted-foreground">–</span>;
    default:
      return <span className="text-muted-foreground">–</span>;
  }
}

export function History({ version, formula }: { version: FormulaVersion; formula: Formula }) {
  const format = useFormat();
  const note = variantNote(version);
  // "v3 (wariant B)" for an approved variant, "v3 A" otherwise (Clarification 1).
  const name = `${versionName(version)}${note ? ` (${note})` : ""}`;
  if (version.history.length === 0) return <p className="text-muted-foreground">Wersja {name} nie ma jeszcze historii zatwierdzania.</p>;
  return (
    <Table aria-label={`Historia wersji ${name}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Data</TableHead>
          <TableHead>Zdarzenie</TableHead>
          <TableHead>Osoba</TableHead>
          <TableHead>Szczegóły</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {version.history.map((event, index) => (
          // History entries are never changed or removed, so the index is a stable key.
          <TableRow key={index}>
            <TableCell className="text-muted-foreground tabular-nums">{format.date(event.at, "medium")}</TableCell>
            <TableCell>{EVENT_LABEL[event.type]}</TableCell>
            <TableCell>{event.by.name}</TableCell>
            <TableCell className="whitespace-normal">
              <Details event={event} formula={formula} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
