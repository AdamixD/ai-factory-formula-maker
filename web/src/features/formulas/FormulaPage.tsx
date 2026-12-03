import { useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Formula } from "@/domain/formula";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { Composition } from "./Composition";
import { NOT_COMPLIANT, VERSION_STATE } from "./labels";

// "Szczegóły receptury" (US-01, US-03, US-04): the formula's header, its composition ("Skład",
// edited by the author of a draft, with the limit check) and its version history with each
// version's product type, newest first. The mock sends marketing only
// versions that were approved, and no composition (the marketing view is US-08).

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
            <TableCell>
              <span className="grid">
                <span className="font-medium tabular-nums">v{version.version}</span>
                <span className="text-muted-foreground">typ {version.productType}</span>
              </span>
            </TableCell>
            <TableCell className="whitespace-normal">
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
  const { user } = useSession();
  const withWork = user ? can(user.role, "formulas.viewWork") : false;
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
  // Loading keeps the page's frame: the header with the number from the address and the sections,
  // so nothing jumps when the formula arrives (UX-STATE-03); a failure is one error with a retry
  // under the header (UX-STATE-04).
  return (
    <PageContainer>
      <PageHeader
        title={formula ? `${formula.number} ${formula.name}` : number}
        description="Szczegóły receptury"
      />
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać receptury." onRetry={retry} />
      ) : (
        <PageSections>
          {withWork ? (
            <PageSection id="composition" title="Skład" description="Fazy, surowce i udziały w % w/w z sumą liczoną na bieżąco.">
              {formula ? <Composition formula={formula} user={user} onFormulaChange={(changed) => setLoad({ status: "ready", formula: changed })} /> : <LoadingState rows={6} label="Wczytywanie składu" />}
            </PageSection>
          ) : null}
          <PageSection id="versions" title="Wersje" description="Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowa wersja.">
            {formula ? <Versions formula={formula} /> : <LoadingState rows={3} label="Wczytywanie receptury" />}
          </PageSection>
        </PageSections>
      )}
    </PageContainer>
  );
}
