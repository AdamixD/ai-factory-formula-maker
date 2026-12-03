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

  if (load.status === "loading") return <LoadingState rows={6} label="Wczytywanie receptury" />;
  if (load.status === "failed") {
    return (
      <ErrorState
        className="min-h-96"
        description="Nie udało się wczytać receptury."
        onRetry={() => {
          setLoad({ status: "loading" });
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  const { formula } = load;
  if (!formula) return <NotFound />;
  return (
    <PageContainer>
      <PageHeader title={`${formula.number} ${formula.name}`} description={`Szczegóły receptury · typ produktu: ${formula.productType}`} />
      <PageSections>
        <PageSection id="versions" title="Wersje" description="Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowa wersja.">
          <Versions formula={formula} />
        </PageSection>
        <PageSection id="composition" title="Skład" description="Fazy, surowce i udziały w % w/w.">
          <EmptyState icon={<ConstructionIcon />} title="Ekran w przygotowaniu" description="Skład receptury pojawi się w kolejnym kroku prototypu." />
        </PageSection>
      </PageSections>
    </PageContainer>
  );
}
