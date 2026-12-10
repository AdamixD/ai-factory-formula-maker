import { ArrowLeftIcon, FileXIcon, InfoIcon, PrinterIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getFormula, getFormulaSheet } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useRouteParams, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState, ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { batchOfParam, DEFAULT_BATCH, unitOf } from "@/domain/batch";
import { decigramsOf, gramsOf, thousandthsOf } from "@/domain/decimal";
import type { Formula, FormulaVersion } from "@/domain/formula";
import { type FormulaSheet as Sheet, mayHaveSheet, sheetVersion } from "@/domain/sheet";
import { PRODUCT_TYPE } from "@/lib/limit-terms";
import { SizeField } from "./BatchSize";
import { massText, phaseName, thousandthsText } from "./labels";
import { sheetSearch } from "./search";

// "Karta receptury" (US-08; FR-19; BR-17, BR-20; specs/037-formula-sheet-marketing-view research
// R1, R2, R7): the sheet of an approved version for a batch size, previewed as an A4 page and
// printed by the browser until report-service produces the PDF (E3). On screen the page sits in
// the product's shell; the print holds only a copy of the sheet kept outside the application
// (hidden on screen), and it is always light (research R1).

type Load =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; formula: Formula | null; version: FormulaVersion | undefined; sheet: Sheet | null };

/**
 * The print holds only the sheet: the application's root is hidden in print while the page is
 * open, and the print copy outside it is shown; the dark class leaves <html> while the print lasts
 * (research R1).
 */
function usePrintOnlySheet() {
  useEffect(() => {
    const root = document.documentElement;
    const app = document.getElementById("root");
    app?.classList.add("print:hidden");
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
      app?.classList.remove("print:hidden");
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
}

/** The sheet: `id` names its heading (the screen and the print copy each have one). */
function SheetContent({ sheet, id }: { sheet: Sheet; id: string }) {
  const format = useFormat();
  const name = `${sheet.formulaNum} ${sheet.formulaName}`;
  const size = decigramsOf(sheet.batchSizeGramQty);
  const unit = unitOf(size);
  const batch = massText(format, size, unit);
  return (
    <>
      <header className="grid gap-4 border-b pb-6">
        <div className="grid gap-1">
          <p className="text-muted-foreground">Karta receptury</p>
          <h2 id={id} className="text-xl font-semibold">
            {name}
          </h2>
        </div>
        <dl className="grid grid-cols-3 gap-4">
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Wersja</dt>
            <dd className="font-medium">v{sheet.versionSeqNum}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Typ produktu</dt>
            <dd className="font-medium">{PRODUCT_TYPE[sheet.productTypeCode]}</dd>
          </div>
          <div className="grid gap-1">
            <dt className="text-muted-foreground">Wielkość partii</dt>
            <dd className="font-medium tabular-nums">{batch}</dd>
          </div>
        </dl>
        {sheet.supersededBy ? (
          <p className="flex items-center gap-2 font-medium">
            <TriangleAlertIcon aria-hidden className="size-4 shrink-0" />
            Wersja nieobowiązująca – zastąpiona przez v{sheet.supersededBy.versionSeqNum} {format.date(sheet.supersededBy.approvalTs, "medium")}
          </p>
        ) : null}
      </header>
      <Table aria-label={`Skład ${sheet.formulaNum} v${sheet.versionSeqNum} dla partii ${batch}`}>
        <TableHeader>
          <TableRow>
            <TableHead>Nazwa INCI</TableHead>
            <TableHead className="text-right">% w/w</TableHead>
            <TableHead className="text-right">Masa</TableHead>
          </TableRow>
        </TableHeader>
        {sheet.phases.map((phase) => (
          <TableBody key={phase.phaseLetterCode}>
            <TableRow className="bg-muted/50 hover:bg-muted/50">
              <TableHead scope="rowgroup" colSpan={3} className="font-medium text-foreground">
                {phaseName(phase)}
              </TableHead>
            </TableRow>
            {phase.lines.map((line, index) => (
              // The sheet's lines are in their phase's order and never change while it is shown.
              <TableRow key={index}>
                <TableCell className="whitespace-normal">{line.inciNames.join(", ")}</TableCell>
                <TableCell className="text-right">
                  <span className="inline-flex items-center justify-end gap-2 tabular-nums">
                    {line.qsFlag ? <StatusBadge label="q.s." tone="info" /> : null}
                    {thousandthsText(format, thousandthsOf(line.lineSharePct))}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{massText(format, decigramsOf(line.massGramQty), unit)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        ))}
        <TableFooter>
          <TableRow>
            <TableHead scope="row">Suma</TableHead>
            <TableCell className="text-right font-medium tabular-nums">{thousandthsText(format, thousandthsOf(sheet.totalSharePct))}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{massText(format, decigramsOf(sheet.totalMassGramQty), unit)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      {sheet.deviations.length > 0 ? (
        <ul className="grid gap-1">
          {sheet.deviations.map((d) => (
            <li key={d.inciName}>
              Zaakceptowane odstępstwo: {d.inciName} {thousandthsText(format, thousandthsOf(d.ingredientTotalSharePct))} % ({d.decidedBy.userName}, {format.date(d.decisionTs, "medium")})
            </li>
          ))}
        </ul>
      ) : null}
      <footer className="grid grid-cols-2 items-end gap-8 border-t pt-6">
        <p>
          Zatwierdzenie: {sheet.approvedBy.userName}, {format.date(sheet.approvalTs, "medium")}
        </p>
        <p className="flex items-end gap-2">
          Podpis:
          <span aria-hidden className="h-6 flex-1 border-b border-foreground" />
        </p>
      </footer>
    </>
  );
}

/** On screen: the sheet as a page in a card. */
function SheetPreview({ sheet }: { sheet: Sheet }) {
  return (
    <Card role="article" aria-labelledby="sheet-title" className="gap-6 px-8 py-8">
      <SheetContent sheet={sheet} id="sheet-title" />
    </Card>
  );
}

/** In print only: the sheet outside the application, which the print hides (research R1). */
function SheetPrint({ sheet }: { sheet: Sheet }) {
  return createPortal(
    <article aria-hidden className="hidden gap-6 bg-background p-0 text-foreground print:grid">
      <SheetContent sheet={sheet} id="sheet-print-title" />
    </article>,
    document.body,
  );
}

export function SheetPage() {
  const { formulaId = "" } = useRouteParams();
  const [search, setSearch] = useUrlState(sheetSearch);
  const [attempt, setAttempt] = useState(0);
  const key = search.version;
  const size = (batchOfParam(search.batch) ?? DEFAULT_BATCH).size;
  usePrintOnlySheet();
  // The answer belongs to the address and attempt it was asked for; another key is still loading. While
  // the sheet of another batch size loads, the page keeps the one it shows, so the size field stays.
  const baseKey = `${formulaId}/${key}/${attempt}`;
  const loadKey = `${baseKey}/${size}`;
  const [result, setResult] = useState<{ key: string; base: string; load: Load } | null>(null);
  const load: Load = result?.key === loadKey || (result?.base === baseKey && result.load.status === "ready") ? result.load : { status: "loading" };

  useEffect(() => {
    let live = true;
    (async () => {
      const formula = await getFormula(formulaId);
      const version = formula ? sheetVersion(formula, key) : undefined;
      // The sheet's data as report-service gets them (contract getFormulaSheet), only for a version that was approved (BR-20).
      const sheet = version && mayHaveSheet(version) ? await getFormulaSheet(version.id, gramsOf(size)) : null;
      return { formula, version, sheet };
    })().then(
      (ready) => live && setResult({ key: loadKey, base: baseKey, load: { status: "ready", ...ready } }),
      () => live && setResult({ key: loadKey, base: baseKey, load: { status: "failed" } }),
    );
    return () => {
      live = false;
    };
  }, [formulaId, key, size, loadKey, baseKey]);

  const ready = load.status === "ready" ? load : null;
  const formula = ready?.formula ?? null;
  const sheet = ready?.sheet ?? null;

  if (ready && !formula) return <NotFound />;
  const back = (
    <Link to="/formulas/$formulaId" params={{ formulaId }} className={buttonVariants({ variant: "outline" })}>
      <ArrowLeftIcon />
      Wróć do receptury
    </Link>
  );
  return (
    <PageContainer width="narrow">
      <div id="sheet-settings" className="grid gap-6">
        <PageHeader
          title="Karta receptury"
          description={formula ? `${formula.formulaNum} ${formula.formulaName}` : "Receptura"}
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
        <>
          <SheetPreview sheet={sheet} />
          <SheetPrint sheet={sheet} />
        </>
      ) : (
        <EmptyState
          icon={<FileXIcon />}
          title="Kartę receptury można przygotować tylko dla zatwierdzonej wersji"
          description="Wybierz wersję obowiązującą lub wcześniejszą zatwierdzoną w sekcji „Wersje” i wróć do receptury."
        />
      )}
    </PageContainer>
  );
}
