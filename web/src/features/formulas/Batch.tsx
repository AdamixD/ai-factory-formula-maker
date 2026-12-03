import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { useFormat } from "@/components/blocks/i18n";
import { LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Batch as BatchOf, BATCH_UNITS, type BatchUnit, batchOf, batchOfParam, batchParam, DEFAULT_BATCH, parseBatchSize } from "@/domain/batch";
import { type Composition, fromThousandths, type Phase, shareOf, type Total as TotalOf, totalOf } from "@/domain/composition";
import { StatusBadge } from "@/components/blocks/data-table";
import { DefinitionRow } from "@/lib/definition";
import { FieldMessage } from "./FieldMessage";
import { phaseName, shareText } from "./labels";
import type { CompositionLoad } from "./useComposition";

// "Partia" of a formula's page (US-07; FR-17, FR-18; specs/018-batch-scaling research R5): the
// chosen version scaled to a batch size kept in the address, with masses rounded per BR-17 and
// costs from the catalogue's current prices. Nothing is saved and nothing is blocked.

type Format = ReturnType<typeof useFormat>;

/** A mass in decigrams: "3 611,5 g" up to 10 kg, "180,575 kg" above (spec Clarifications). */
function massText(format: Format, mass: number, unit: BatchUnit): string {
  return unit === "g"
    ? `${format.number(mass / 10, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} g`
    : `${format.number(mass / 10_000, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`;
}

/** An amount in grosze: "21,50 zł". */
const moneyText = (format: Format, grosze: number) => `${format.number(grosze / 100, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`;

/** An ISO date as the department writes a price date: "02.09.2026" (spec Clarifications). */
const dayText = (iso: string) => iso.split("-").reverse().join(".");

/** A difference with its sign: "−1,0 g", "+0,1 g", "0,0 g". */
function differenceText(format: Format, difference: number, unit: BatchUnit): string {
  const text = massText(format, Math.abs(difference), unit);
  return difference < 0 ? `−${text}` : difference > 0 ? `+${text}` : text;
}

/** The pilot and the production batch (SRC-04@v1 §Ustalenia). */
const QUICK = [batchParam("5", "kg"), batchParam("250", "kg")];

function SizeField({ value, onChange }: { value: string; onChange: (param: string) => void }) {
  const id = useId();
  const current = batchOfParam(value) ?? DEFAULT_BATCH;
  // The field keeps its own text while it is invalid; the table keeps the last valid size. A valid
  // draft that no longer matches the address (Back, a quick choice) gives way to the address.
  const [draft, setDraft] = useState<{ text: string; unit: BatchUnit }>({ text: current.text, unit: current.unit });
  const parsedDraft = parseBatchSize(draft.text, draft.unit);
  const shown = parsedDraft.ok && batchParam(draft.text, draft.unit) !== value ? { text: current.text, unit: current.unit } : draft;
  const parsed = parseBatchSize(shown.text, shown.unit);
  const error = parsed.ok ? undefined : parsed.message;

  function change(text: string, unit: BatchUnit) {
    setDraft({ text, unit });
    const next = parseBatchSize(text, unit);
    if (next.ok && batchParam(text, unit) !== value) onChange(batchParam(text, unit));
  }

  return (
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={`${id}-size`}>Wielkość partii</FieldLabel>
        <FieldDescription id={`${id}-hint`}>Od 1 g do 1 000 kg; w kg do 3 miejsc po przecinku.</FieldDescription>
        <FieldMessage id={`${id}-error`} error={error} />
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={`${id}-size`}
            inputMode="decimal"
            className="w-32"
            value={shown.text}
            onChange={(event) => change(event.target.value, shown.unit)}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}
          />
          <Select items={BATCH_UNITS.map((u) => ({ value: u, label: u }))} value={shown.unit} onValueChange={(unit) => change(shown.text, unit as BatchUnit)}>
            <SelectTrigger className="w-20" aria-label="Jednostka wielkości partii">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BATCH_UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ToggleGroup
            variant="outline"
            aria-label="Typowa wielkość partii"
            value={QUICK.includes(value) ? [value] : []}
            onValueChange={(pressed: string[]) => {
              const next = batchOfParam(pressed[0] ?? "");
              if (next) change(next.text, next.unit);
            }}
          >
            {QUICK.map((param) => (
              <ToggleGroupItem key={param} value={param}>
                {param.replace("kg", " kg")}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      </Field>
  );
}

function PhaseRows({ phase, batch, total, format }: { phase: Phase; batch: BatchOf; total: TotalOf; format: Format }) {
  return (
    <TableBody>
      <TableRow className="bg-muted/50 hover:bg-muted/50">
        <TableHead scope="rowgroup" colSpan={5} className="font-medium text-foreground">
          {phaseName(phase)}
        </TableHead>
      </TableRow>
      {phase.lines.map((line) => {
        const scaled = batch.lines.find((l) => l.lineId === line.id);
        const share = shareOf(line, total);
        return (
          <TableRow key={line.id}>
            <TableCell className="whitespace-normal">
              <span className="font-mono font-medium">{line.rawMaterial.code}</span> <span className="font-medium">{line.rawMaterial.tradeName}</span>
            </TableCell>
            <TableCell className="text-right">
              <span className="inline-flex items-center justify-end gap-2 tabular-nums">
                {line.qs ? <StatusBadge label="q.s." tone="info" /> : null}
                {share === null ? "–" : shareText(format, share)}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">{scaled?.mass == null ? "–" : massText(format, scaled.mass, batch.unit)}</TableCell>
            <TableCell className="text-right tabular-nums">{format.number(line.rawMaterial.price, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</TableCell>
            <TableCell className="text-right tabular-nums">{scaled?.cost == null ? "–" : moneyText(format, scaled.cost)}</TableCell>
          </TableRow>
        );
      })}
    </TableBody>
  );
}

function BatchTable({ composition, total, batch }: { composition: Composition; total: TotalOf; batch: BatchOf }) {
  const format = useFormat();
  return (
    <Table aria-label={`Partia receptury ${composition.number} v${composition.version}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Surowiec</TableHead>
          <TableHead className="text-right">% w/w</TableHead>
          <TableHead className="text-right">Masa</TableHead>
          <TableHead className="text-right">Cena PLN/kg</TableHead>
          <TableHead className="text-right">Koszt</TableHead>
        </TableRow>
      </TableHeader>
      {composition.phases.map((phase) => (
        <PhaseRows key={phase.letter} phase={phase} batch={batch} total={total} format={format} />
      ))}
      <TableFooter>
        <TableRow>
          <TableHead scope="row">Suma mas</TableHead>
          <TableCell />
          <TableCell className="text-right font-medium tabular-nums">{massText(format, batch.total, batch.unit)}</TableCell>
          <TableHead scope="row" className="text-right">
            Koszt partii
          </TableHead>
          <TableCell className="text-right font-medium tabular-nums">{batch.complete ? moneyText(format, batch.cost) : `${moneyText(format, batch.cost)} (niepełny)`}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

function Summary({ batch }: { batch: BatchOf }) {
  const format = useFormat();
  return (
    <dl className="grid gap-2">
      <DefinitionRow term="Wielkość partii">
        <span className="tabular-nums">{massText(format, batch.size, batch.unit)}</span>
      </DefinitionRow>
      <DefinitionRow term="Różnica">
        <span className="tabular-nums">{differenceText(format, batch.difference, batch.unit)}</span>
      </DefinitionRow>
      <DefinitionRow term="Koszt 1 kg">
        <span className="tabular-nums">{batch.complete ? `${moneyText(format, batch.costPerKg)}/kg` : "–"}</span>
      </DefinitionRow>
      <DefinitionRow term="Źródło cen">{batch.oldestPriceDate ? `Ceny z katalogu, najstarsza z dnia ${dayText(batch.oldestPriceDate)}` : "–"}</DefinitionRow>
    </dl>
  );
}

export function Batch({ load, param, onParamChange }: { load: CompositionLoad; param: string; onParamChange: (param: string) => void }) {
  const format = useFormat();
  const size = (batchOfParam(param) ?? DEFAULT_BATCH).size;
  const composition = load.status === "ready" ? load.composition : null;
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const batch = useMemo(() => (composition && total ? batchOf(composition.phases, size, total) : null), [composition, size, total]);
  const hasLines = composition?.phases.some((p) => p.lines.length > 0) ?? false;
  return (
    <div className="grid gap-4">
      <SizeField value={param} onChange={onParamChange} />
      {load.status === "failed" ? (
        // one error with its retry per page: "Skład" above offers it (UX-STATE-04)
        <p className="text-muted-foreground">Partii nie można przeliczyć, bo nie udało się wczytać składu.</p>
      ) : !composition || !batch || !total ? (
        <LoadingState rows={4} label="Wczytywanie partii" />
      ) : !hasLines ? (
        <p className="text-muted-foreground">Skład nie ma jeszcze surowców do przeliczenia.</p>
      ) : (
        <>
          {total.status === "overflow" ? (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertTitle>Pozostałe składniki przekraczają 100 % o {shareText(format, fromThousandths(total.difference))} %</AlertTitle>
              <AlertDescription>Woda q.s. nie ma masy, a koszt partii jest niepełny.</AlertDescription>
            </Alert>
          ) : total.status !== "within" ? (
            <Alert>
              <TriangleAlertIcon />
              <AlertTitle>Skład nie sumuje się do 100 % – masy nie dają pełnej partii</AlertTitle>
              <AlertDescription>
                <span className="flex flex-wrap items-center gap-2">
                  {/* amber like the total of "Skład" (spec FR-005); the catalogue's Alert has no warning variant */}
                  <StatusBadge
                    label={`${total.status === "missing" ? "Brakuje" : "Nadmiar"} ${shareText(format, fromThousandths(total.difference))} %`}
                    tone="warning"
                  />
                  <span>Suma składu {shareText(format, fromThousandths(total.total))} %; masy policzono z udziałów.</span>
                </span>
              </AlertDescription>
            </Alert>
          ) : null}
          <BatchTable composition={composition} total={total} batch={batch} />
          <Summary batch={batch} />
        </>
      )}
    </div>
  );
}
