import { ArrowLeftRightIcon, EqualIcon } from "lucide-react";
import { cn } from "cn";
import { useEffect, useMemo, useState } from "react";
import { getComposition, getFormula } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useRouteParams, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState, ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { type ComparedSide, compareCompositions, type ComparisonRow } from "@/domain/comparison";
import { type Composition, phaseLabel } from "@/domain/composition";
import { findShownVersion, type Formula, versionName } from "@/domain/formula";
import { phaseName, thousandthsText } from "./labels";
import { comparisonSearch } from "./search";

// "Porównanie" (US-06; FR-36; spec Clarification 4 and defaults, specs/029-parallel-variants
// research R8): two versions or variants of a formula side by side in one table, rows by the left
// side's phases, then the lines only on the right; each difference marked, a different total too
// (T-03, CR-005). The address keeps the two versions by their ids (`?left=<id>&right=<id>`). Not for
// a marketing viewer (the route needs Formula.Reader).

type Load =
  | { status: "loading" }
  | { status: "failed" }
  | { status: "ready"; formula: Formula | null; left: Composition | null; right: Composition | null };

function Side({ side }: { side: ComparedSide | null }) {
  const format = useFormat();
  if (!side) return <span className="text-muted-foreground">–</span>;
  return (
    <span className="inline-flex items-center justify-end gap-2 tabular-nums">
      {side.qs ? <StatusBadge label="q.s." tone="info" /> : null}
      {side.share === null ? "–" : thousandthsText(format, side.share)}
    </span>
  );
}

/** A difference right minus left in % w/w with its sign: "+0,020", "−0,300". */
function signed(format: Parameters<typeof thousandthsText>[0], difference: number) {
  return `${difference > 0 ? "+" : "−"}${thousandthsText(format, Math.abs(difference))}`;
}

function Markers({ row, leftName, rightName }: { row: ComparisonRow; leftName: string; rightName: string }) {
  const format = useFormat();
  if (row.markers.length === 0) return <span className="text-muted-foreground">–</span>;
  return (
    <span className="flex flex-wrap gap-2">
      {row.markers.map((marker) => {
        switch (marker) {
          case "only-left":
            return <StatusBadge key={marker} label={`tylko w ${leftName}`} tone="warning" />;
          case "only-right":
            return <StatusBadge key={marker} label={`tylko w ${rightName}`} tone="warning" />;
          case "phase":
            return <StatusBadge key={marker} label="inna faza" tone="info" />;
          case "share": {
            const d = row.difference;
            const text = d === null ? "" : ` ${signed(format, d)}`;
            return <StatusBadge key={marker} label={`inny udział${text}`} tone="info" />;
          }
        }
      })}
    </span>
  );
}

function Row({ row, leftName, rightName }: { row: ComparisonRow; leftName: string; rightName: string }) {
  return (
    <TableRow>
      <TableCell>
        <span className="grid">
          <span className="font-mono">{row.rawMaterial.rawMaterialCode}</span>
          <span className="text-muted-foreground">{row.rawMaterial.tradeName}</span>
        </span>
      </TableCell>
      <TableCell className="tabular-nums">{row.left ? phaseLabel(row.left.phase) : "–"}</TableCell>
      <TableCell className="text-right">
        <Side side={row.left} />
      </TableCell>
      <TableCell className="tabular-nums">{row.right ? phaseLabel(row.right.phase) : "–"}</TableCell>
      <TableCell className="text-right">
        <Side side={row.right} />
      </TableCell>
      <TableCell className="whitespace-normal">
        <Markers row={row} leftName={leftName} rightName={rightName} />
      </TableCell>
    </TableRow>
  );
}

export function ComparisonPage() {
  const { formulaId = "" } = useRouteParams();
  const format = useFormat();
  const [search, setSearch] = useUrlState(comparisonSearch);
  const [attempt, setAttempt] = useState(0);
  const leftKey = search.left;
  const rightKey = search.right;
  // The answer belongs to the address and attempt it was asked for; another key is still loading.
  const key = `${formulaId}/${leftKey}/${rightKey}/${attempt}`;
  const [result, setResult] = useState<{ key: string; load: Load } | null>(null);
  const load: Load = result?.key === key ? result.load : { status: "loading" };

  useEffect(() => {
    let live = true;
    (async () => {
      const formula = await getFormula(formulaId);
      const known = (key: string) => Boolean(formula && key && findShownVersion(formula, key));
      const pair = known(leftKey) && known(rightKey) && leftKey !== rightKey;
      const [left, right] = pair ? await Promise.all([getComposition(leftKey), getComposition(rightKey)]) : [null, null];
      return { formula, left, right };
    })().then(
      (ready) => live && setResult({ key, load: { status: "ready", ...ready } }),
      () => live && setResult({ key, load: { status: "failed" } }),
    );
    return () => {
      live = false;
    };
  }, [formulaId, leftKey, rightKey, key]);

  const ready = load.status === "ready" ? load : null;
  const formula = ready?.formula ?? null;
  const leftVersion = formula ? findShownVersion(formula, leftKey) : undefined;
  const rightVersion = formula ? findShownVersion(formula, rightKey) : undefined;
  const leftName = leftVersion ? versionName(leftVersion) : "";
  const rightName = rightVersion ? versionName(rightVersion) : "";
  const comparison = useMemo(() => (ready?.left && ready.right ? compareCompositions(ready.left, ready.right) : null), [ready]);

  if (ready && !ready.formula) return <NotFound />;

  const back = (
    <Link to="/formulas/$formulaId" params={{ formulaId }} // cn merges the conflicting border classes of the variant (twMerge), as Button does.
      className={cn(buttonVariants({ variant: "outline" }))}>
      Wróć do receptury
    </Link>
  );
  // Rows grouped by the left side's phases; the lines only on the right follow (research R8).
  const groups = ready?.left
    ? [
        ...ready.left.phases.map((phase) => ({
          title: phaseName(phase),
          rows: comparison?.rows.filter((row) => row.left?.phase === phase.phaseLetterCode) ?? [],
        })),
        { title: `Tylko w ${rightName}`, rows: comparison?.rows.filter((row) => !row.left) ?? [] },
      ].filter((group) => group.rows.length > 0)
    : [];

  return (
    <PageContainer>
      <PageHeader
        title={formula ? `${formula.formulaNum} ${formula.formulaName}` : "Porównanie"}
        description={leftVersion && rightVersion ? `Porównanie ${leftName} i ${rightName}: skład po fazach, z zaznaczonymi różnicami.` : "Porównanie dwóch wersji receptury."}
        actions={
          <>
            {comparison ? (
              <Button type="button" variant="outline" onClick={() => setSearch({ left: rightKey, right: leftKey })}>
                <ArrowLeftRightIcon data-icon="inline-start" aria-hidden />
                Zamień strony
              </Button>
            ) : null}
            {back}
          </>
        }
      />
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać porównania." onRetry={() => setAttempt((n) => n + 1)} />
      ) : load.status === "loading" ? (
        <LoadingState rows={8} label="Wczytywanie porównania" />
      ) : !comparison ? (
        <EmptyState
          title="Nie ma czego porównać"
          description={`Receptura ${formula?.formulaNum ?? ""} nie ma dwóch różnych wersji wskazanych w adresie. Zaznacz dwie wersje w sekcji „Wersje” i wybierz „Porównaj”.`}
          action={back}
        />
      ) : (
        <div className="grid gap-4">
          {comparison.identical ? (
            <Alert>
              <EqualIcon />
              <AlertTitle>Brak różnic</AlertTitle>
              <AlertDescription>
                Składy {leftName} i {rightName} są takie same: te same surowce w tych samych fazach i udziałach.
              </AlertDescription>
            </Alert>
          ) : null}
          <Table aria-label={`Porównanie ${leftName} i ${rightName}`}>
            <TableHeader>
              <TableRow>
                <TableHead>Surowiec</TableHead>
                <TableHead>Faza {leftName}</TableHead>
                <TableHead className="text-right">Udział {leftName}</TableHead>
                <TableHead>Faza {rightName}</TableHead>
                <TableHead className="text-right">Udział {rightName}</TableHead>
                <TableHead>Różnice</TableHead>
              </TableRow>
            </TableHeader>
            {groups.map((group) => (
              <TableBody key={group.title}>
                <TableRow className="bg-muted/50 hover:bg-muted/50">
                  <TableHead scope="rowgroup" colSpan={6} className="font-medium text-foreground">
                    {group.title}
                  </TableHead>
                </TableRow>
                {group.rows.map((row) => (
                  // A raw material appears once per phase of each side (BR-24), so code and phases identify a row.
                  <Row key={`${row.rawMaterial.id}-${row.left?.phase ?? ""}-${row.right?.phase ?? ""}`} row={row} leftName={leftName} rightName={rightName} />
                ))}
              </TableBody>
            ))}
            <TableFooter>
              <TableRow>
                <TableHead scope="row">Suma % w/w</TableHead>
                <TableCell />
                <TableCell className="text-right tabular-nums">{thousandthsText(format, comparison.totals.left)}</TableCell>
                <TableCell />
                <TableCell className="text-right tabular-nums">{thousandthsText(format, comparison.totals.right)}</TableCell>
                <TableCell className="whitespace-normal">
                  {comparison.totals.difference === null ? null : <StatusBadge label={`inna suma ${signed(format, comparison.totals.difference)}`} tone="info" />}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
    </PageContainer>
  );
}
