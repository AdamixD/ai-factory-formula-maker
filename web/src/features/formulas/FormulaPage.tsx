import { ConstructionIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { EmptyState, ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Formula } from "@/domain/formula";
import { NOT_COMPLIANT, VERSION_STATE } from "./labels";

// "Szczegóły receptury" (US-01): the formula's header and its version history, newest first.
// The composition comes with US-03. The mock sends marketing only versions that were approved.

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; formula: Formula | null };

function Versions({ formula }: { formula: Formula }) {
  const format = useFormat();
  return (
    <Table aria-label={`Wersje receptury ${formula.number}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Wersja</TableHead>
          <TableHead>Stan</TableHead>
          <TableHead>Autor</TableHead>
          <TableHead>Utworzona</TableHead>
          <TableHead>Zatwierdzenie</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {formula.versions.map((version) => (
          <TableRow key={version.version}>
            <TableCell className="font-medium tabular-nums">v{version.version}</TableCell>
            <TableCell>
              <span className="flex flex-wrap gap-2">
                <StatusBadge {...VERSION_STATE[version.state]} />
                {version.deviationAccepted ? <StatusBadge label="Z odstępstwem" tone="warning" /> : null}
                {version.notCompliant && version.state === "approved" ? <StatusBadge label={NOT_COMPLIANT} tone="destructive" /> : null}
              </span>
            </TableCell>
            <TableCell>{version.author.name}</TableCell>
            <TableCell className="text-muted-foreground tabular-nums">{format.date(version.createdAt, "medium")}</TableCell>
            <TableCell>
              {version.approver && version.approvedAt ? (
                <span className="grid">
                  <span>{version.approver.name}</span>
                  <span className="text-muted-foreground tabular-nums">{format.date(version.approvedAt, "medium")}</span>
                </span>
              ) : (
                <span className="text-muted-foreground">–</span>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function FormulaPage() {
  const { number = "" } = useRouteParams();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    getFormula(number).then(
      (formula) => live && setLoad({ status: "ready", formula }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [number, attempt]);

  const retry = () => {
    setLoad({ status: "loading" });
    setAttempt((n) => n + 1);
  };
  if (load.status === "ready" && !load.formula) return <NotFound />;
  const formula = load.status === "ready" ? load.formula : null;
  // Loading and a failure keep the page's frame: the header with the number from the address
  // and the sections, so nothing jumps when the formula arrives (UX-STATE-03, UX-STATE-04).
  return (
    <PageContainer>
      <PageHeader
        title={formula ? `${formula.number} ${formula.name}` : number}
        description={formula ? `Szczegóły receptury · typ produktu: ${formula.productType}` : "Szczegóły receptury"}
      />
      <PageSections>
        <PageSection id="versions" title="Wersje" description="Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowa wersja.">
          {formula ? (
            <Versions formula={formula} />
          ) : load.status === "failed" ? (
            <ErrorState description="Nie udało się wczytać receptury." onRetry={retry} />
          ) : (
            <LoadingState rows={3} label="Wczytywanie receptury" />
          )}
        </PageSection>
        <PageSection id="composition" title="Skład" description="Fazy, surowce i udziały w % w/w.">
          <EmptyState icon={<ConstructionIcon />} title="Ekran w przygotowaniu" description="Skład receptury pojawi się w kolejnym kroku prototypu." />
        </PageSection>
      </PageSections>
    </PageContainer>
  );
}
