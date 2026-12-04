import { CircleAlertIcon, FileTextIcon, TriangleAlertIcon } from "lucide-react";
import { useMemo } from "react";
import { useFormat } from "@/components/blocks/i18n";
import { Link } from "@/components/blocks/navigation";
import { LoadingState } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type Batch as BatchOf, type BatchUnit, batchOf, batchOfParam, DEFAULT_BATCH } from "@/domain/batch";
import { type Composition, fromThousandths, type Phase, shareOf, type Total as TotalOf, totalOf } from "@/domain/composition";
import { StatusBadge } from "@/components/blocks/data-table";
import { DefinitionRow } from "@/lib/definition";
import { SizeField } from "./BatchSize";
import { type Format, massText, phaseName, shareText } from "./labels";
import type { CompositionLoad } from "./useComposition";

// "Partia" of a formula's page (US-07; FR-17; specs/018-batch-scaling research R5): the chosen
// version scaled to a batch size kept in the address, with masses rounded per BR-17. Nothing is
// saved and nothing is blocked. The batch cost left with FR-18 (CR-002, specs/024-remove-prices).
// "Karta receptury" opens the sheet of an approved version for the batch size (US-08; FR-19,
// BR-20; specs/037-formula-sheet-marketing-view research R6).

/** A difference with its sign: "−1,0 g", "+0,1 g", "0,0 g". */
function differenceText(format: Format, difference: number, unit: BatchUnit): string {
  const text = massText(format, Math.abs(difference), unit);
  return difference < 0 ? `−${text}` : difference > 0 ? `+${text}` : text;
}

function PhaseRows({ phase, batch, total, format }: { phase: Phase; batch: BatchOf; total: TotalOf; format: Format }) {
  return (
    <TableBody>
      <TableRow className="bg-muted/50 hover:bg-muted/50">
        <TableHead scope="rowgroup" colSpan={3} className="font-medium text-foreground">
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
          </TableRow>
        );
      })}
    </TableBody>
  );
}

function BatchTable({ composition, total, batch, name }: { composition: Composition; total: TotalOf; batch: BatchOf; name: string }) {
  const format = useFormat();
  return (
    <Table aria-label={`Partia receptury ${composition.number} ${name}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Surowiec</TableHead>
          <TableHead className="text-right">% w/w</TableHead>
          <TableHead className="text-right">Masa</TableHead>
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
    </dl>
  );
}

/** The sheet of the chosen version: its formula and the address form of its key ("v2"), or null when it is not approved. */
export type SheetTarget = { number: string; version: string } | null;

function SheetAction({ sheet, param }: { sheet: SheetTarget; param: string }) {
  if (!sheet) return <p className="text-muted-foreground">Kartę receptury można przygotować tylko dla zatwierdzonej wersji.</p>;
  return (
    <div>
      <Link
        to="/formulas/$number/sheet"
        params={{ number: sheet.number }}
        search={{ version: sheet.version, batch: param }}
        className={buttonVariants({ variant: "outline" })}
      >
        <FileTextIcon />
        Karta receptury
      </Link>
    </div>
  );
}

/** `name`: the chosen version's name, such as "v3 A" (US-06); `sheet`: its formula sheet (US-08). */
export function Batch({
  load,
  name,
  param,
  onParamChange,
  sheet,
}: {
  load: CompositionLoad;
  name: string;
  param: string;
  onParamChange: (param: string) => void;
  sheet: SheetTarget;
}) {
  const format = useFormat();
  const size = (batchOfParam(param) ?? DEFAULT_BATCH).size;
  const composition = load.status === "ready" ? load.composition : null;
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const batch = useMemo(() => (composition && total ? batchOf(composition.phases, size, total) : null), [composition, size, total]);
  const hasLines = composition?.phases.some((p) => p.lines.length > 0) ?? false;
  return (
    <div className="grid gap-4">
      <SizeField value={param} onChange={onParamChange} />
      <SheetAction sheet={sheet} param={param} />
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
              <AlertDescription>Woda q.s. nie ma masy, więc masy nie dają pełnej partii.</AlertDescription>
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
          <BatchTable composition={composition} total={total} batch={batch} name={name} />
          <Summary batch={batch} />
        </>
      )}
    </div>
  );
}
