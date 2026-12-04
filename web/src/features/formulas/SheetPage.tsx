import { ArrowLeftIcon, FileXIcon, InfoIcon, PrinterIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getComposition, getFormula } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useRouteParams, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState, ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { batchOfParam, DEFAULT_BATCH } from "@/domain/batch";
import { type Composition, fromThousandths } from "@/domain/composition";
import { type Formula, type FormulaVersion, versionKey } from "@/domain/formula";
import { mayHaveSheet, type Sheet, sheetOf, sheetVersion } from "@/domain/sheet";
import { PRODUCT_TYPE } from "@/lib/limit-terms";
import { SizeField } from "./BatchSize";
import { massText, phaseName, shareText } from "./labels";
import { paramKey, sheetSearch } from "./search";

// "Karta receptury" (US-08; FR-19; BR-17, BR-20; specs/037-formula-sheet-marketing-view research
// R1, R2, R7): the sheet of an approved version for a batch size, previewed as an A4 page and
// printed by the browser until report-service produces the PDF (E3). The page has no shell; its
// toolbar and note are not printed, and the print is always light.

type Load =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; formula: Formula | null; version: FormulaVersion | undefined; composition: Composition | null };

/** Prints in the light mode: the dark class leaves <html> while the print lasts (research R1). */
function useLightPrint() {
  useEffect(() => {
    const root = document.documentElement;
    let wasDark = false;
    const before = () => {
      wasDark = root.classList.contains("dark");
      root.classList.remove("dark");
    };
    const after = () => {
      if (wasDark) root.classList.add("dark");
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
}

function SheetDocument({ sheet }: { sheet: Sheet }) {
  const format = useFormat();
  const name = `${sheet.number} ${sheet.name}`;
  const batch = massText(format, sheet.batch.size, sheet.batch.unit);
  return (
    <article
      aria-labelledby="sheet-title"
      className="grid gap-6 rounded-lg border bg-card p-8 text-card-foreground print:rounded-none print:border-0 print:p-0"
    >
      <header className="grid gap-4 border-b pb-6">
        <div className="grid gap-1">
          <p className="text-muted-foreground">Karta receptury</p>
          <h2 id="sheet-title" className="text-xl font-semibold">
            {name}
          </h2>
        </div>
        <dl className="grid grid-cols-3 gap-4">
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Wersja</dt>
            <dd className="font-medium">v{sheet.version}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Typ produktu</dt>
            <dd className="font-medium">{PRODUCT_TYPE[sheet.productType]}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Wielkość partii</dt>
            <dd className="font-medium tabular-nums">{batch}</dd>
          </div>
        </dl>
        {sheet.supersededBy ? (
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
            Wersja nieobowiązująca – zastąpiona przez v{sheet.supersededBy.version} {format.date(sheet.supersededBy.approvedAt, "medium")}
          </p>
        ) : null}
      </header>
      <Table aria-label={`Skład ${sheet.number} v${sheet.version} dla partii ${batch}`}>
        <TableHeader>
          <TableRow>
            <TableHead>Nazwa INCI</TableHead>
            <TableHead className="text-right">% w/w</TableHead>
            <TableHead className="text-right">Masa</TableHead>
          </TableRow>
        </TableHeader>
        {sheet.phases.map((phase) => (
          <TableBody key={phase.letter}>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead scope="rowgroup" colSpan={3} className="font-medium text-foreground">
                {phaseName(phase)}
              </TableHead>
            </TableRow>
            {phase.lines.map((line) => (
              <TableRow key={line.id}>
                <TableCell className="whitespace-normal">{line.inci}</TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex items-center justify-end gap-2 tabular-nums">
                    {line.qs ? <StatusBadge label="q.s." tone="info" /> : null}
                    {shareText(format, fromThousandths(line.share))}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{massText(format, line.mass, sheet.batch.unit)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        ))}
        <TableFooter>
          <TableRow>
            <TableHead scope="row">Suma</TableHead>
            <TableCell className="text-right font-medium tabular-nums">{shareText(format, fromThousandths(sheet.total.share))}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{massText(format, sheet.total.mass, sheet.batch.unit)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      {sheet.deviations.length > 0 ? (
        <ul className="grid gap-1">
          {sheet.deviations.map((d) => (
            <li key={d.inci}>
              Zaakceptowane odstępstwo: {d.inci} {shareText(format, fromThousandths(d.total))} % ({d.by.name}, {format.date(d.at, "medium")})
            </li>
          ))}
        </ul>
      ) : null}
      <footer className="grid grid-cols-2 items-end gap-8 border-t pt-6">
        <p>
          Zatwierdzenie: {sheet.approval.by.name}, {format.date(sheet.approval.at, "medium")}
        </p>
        <p className="flex items-end gap-2">
          Podpis:
          <span aria-hidden className="h-6 flex-1 border-b border-foreground" />
        </p>
      </footer>
    </article>
  );
}

export function SheetPage() {
  const { number = "" } = useRouteParams();
  const format = useFormat();
  const [search, setSearch] = useUrlState(sheetSearch);
  const [attempt, setAttempt] = useState(0);
  const key = paramKey(search.version);
  const size = (batchOfParam(search.batch) ?? DEFAULT_BATCH).size;
  useLightPrint();
  // The answer belongs to the address and attempt it was asked for; another key is still loading.
  const loadKey = `${number}/${key}/${attempt}`;
  const [result, setResult] = useState<{ key: string; load: Load } | null>(null);
  const load: Load = result?.key === loadKey ? result.load : { status: "loading" };

  useEffect(() => {
    let live = true;
    (async () => {
      const formula = await getFormula(number);
      const version = formula ? sheetVersion(formula, key) : undefined;
      const composition = formula && version && mayHaveSheet(version) ? await getComposition(number, versionKey(version)) : null;
      return { formula, version, composition };
    })().then(
      (ready) => live && setResult({ key: loadKey, load: { status: "ready", ...ready } }),
      () => live && setResult({ key: loadKey, load: { status: "failed" } }),
    );
    return () => {
      live = false;
    };
  }, [number, key, loadKey]);

  const ready = load.status === "ready" ? load : null;
  const formula = ready?.formula ?? null;
  const sheet = useMemo(
    () => (ready?.formula && ready.version && ready.composition ? sheetOf(ready.formula, ready.version, ready.composition, size) : null),
    [ready, size],
  );

  useEffect(() => {
    if (!sheet) return;
    const previous = document.title;
    document.title = `Karta receptury ${sheet.number} v${sheet.version} · ${massText(format, sheet.batch.size, sheet.batch.unit)} · formula-maker`;
    return () => {
      document.title = previous;
    };
  }, [sheet, format]);

  if (ready && !formula) return <NotFound />;
  const back = (
    <Link to="/formulas/$number" params={{ number }} className={buttonVariants({ variant: "outline" })}>
      <ArrowLeftIcon />
      Wróć do receptury
    </Link>
  );
  return (
    <div className="min-h-screen bg-background px-4 py-8 print:p-0">
      <PageContainer width="narrow">
        <div className="grid gap-6 print:hidden">
          <PageHeader
            title="Karta receptury"
            description={formula ? `${formula.number} ${formula.name}` : number}
            actions={
              <>
                {back}
                {sheet ? (
                  <Button onClick={() => window.print()}>
                    <PrinterIcon />
                    Drukuj
                  </Button>
                ) : null}
              </>
            }
          />
          {sheet ? (
            <>
              <SizeField value={search.batch} onChange={(batch) => setSearch({ batch }, { replace: true })} />
              <Alert>
                <InfoIcon />
                <AlertDescription>Podgląd. W wersji docelowej plik PDF przygotuje serwis raportów.</AlertDescription>
              </Alert>
            </>
          ) : null}
        </div>
        {load.status === "failed" ? (
          <ErrorState description="Nie udało się wczytać karty receptury." onRetry={() => setAttempt((n) => n + 1)} />
        ) : load.status === "loading" ? (
          <LoadingState rows={8} label="Wczytywanie karty receptury" />
        ) : sheet ? (
          <SheetDocument sheet={sheet} />
        ) : (
          <EmptyState
            icon={<FileXIcon />}
            title="Kartę receptury można przygotować tylko dla zatwierdzonej wersji"
            description="Wybierz wersję obowiązującą lub wcześniejszą zatwierdzoną w sekcji „Wersje”."
            action={back}
          />
        )}
      </PageContainer>
    </div>
  );
}
