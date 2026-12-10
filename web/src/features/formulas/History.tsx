import { useFormat } from "@/components/blocks/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { VersionEvent } from "@/domain/approval";
import { type Formula, type FormulaVersion, variantNote, versionName } from "@/domain/formula";
import { percentText } from "@/lib/limit-terms";
import { EVENT_LABEL, selectedName, sourceName } from "./labels";

// The approval history of the chosen version, oldest first (US-05; spec FR-012; NFR-02): every
// submission, withdrawal, return with its comment, deviation request and decision, and the
// approval with the warnings it acknowledged; a variant's start, its closure as not selected and the
// expiry of its pending deviation requests then (US-06, specs/029-parallel-variants research R3); a
// take-over, a discard and the start of a copy (US-09, specs/034-copy-take-over-discard research R3).

function Details({ event, formula }: { event: VersionEvent; formula: Formula }) {
  const format = useFormat();
  const total = event.ingredientTotalSharePct ? <span className="tabular-nums">{percentText(format, event.ingredientTotalSharePct)}</span> : null;
  switch (event.versionEventTypeCode) {
    case "returned":
      return <span className="whitespace-pre-line">{event.commentDesc}</span>;
    case "deviation_requested":
      return (
        <span className="grid">
          <span>
            {event.inciName} {total}
          </span>
          <span className="whitespace-pre-line text-muted-foreground">{event.commentDesc}</span>
        </span>
      );
    case "deviation_accepted":
      return (
        <span>
          {event.inciName} {total}
        </span>
      );
    case "deviation_rejected":
      return (
        <span className="grid">
          <span>{event.inciName}</span>
          <span className="whitespace-pre-line text-muted-foreground">{event.commentDesc}</span>
        </span>
      );
    case "created":
      return event.relatedFormulaVersion ? <span>z {sourceName(event.relatedFormulaVersion, formula)}</span> : <span className="text-muted-foreground">–</span>;
    case "not_selected":
      return event.relatedFormulaVersion ? <span>zatwierdzono {selectedName(event.relatedFormulaVersion, formula)}</span> : <span className="text-muted-foreground">–</span>;
    case "deviation_expired":
      return <span>{event.inciName} – wariant niewybrany</span>;
    // Names are never declined (US-09 research R4): the person follows a colon.
    case "taken_over":
      return <span>poprzedni autor: {event.previousAuthor?.userName}</span>;
    case "copied":
      return (
        <span>
          z {event.relatedFormulaVersion?.formulaNum} {event.relatedFormulaVersion?.versionName}
        </span>
      );
    case "approved":
      return (event.acknowledged ?? []).length > 0 ? <span>Potwierdzone ostrzeżenia: {(event.acknowledged ?? []).join(", ")}</span> : <span className="text-muted-foreground">–</span>;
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
            <TableCell className="text-muted-foreground tabular-nums">{format.date(event.eventTs, "medium")}</TableCell>
            <TableCell>{EVENT_LABEL[event.versionEventTypeCode]}</TableCell>
            <TableCell>{event.performedBy.userName}</TableCell>
            <TableCell className="whitespace-normal">
              <Details event={event} formula={formula} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
