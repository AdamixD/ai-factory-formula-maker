import { useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { useRouteParams, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Formula } from "@/domain/formula";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { Approval } from "./Approval";
import { Batch } from "./Batch";
import { Composition } from "./Composition";
import { NOT_COMPLIANT, VERSION_STATE } from "./labels";
import { History } from "./History";
import { formulaSearch } from "./search";
import { useApproval } from "./useApproval";
import { useComposition } from "./useComposition";
import { chosenVersion } from "./versions";

// "Szczegóły receptury" (US-01, US-03, US-04): the formula's header, its composition ("Skład",
// edited by the author of a draft, with the limit check) and its version history with each
// version's product type, newest first; "Partia" scales the chosen version to a batch (US-07);
// "Zatwierdzanie" above "Skład" and "Historia" at the end carry its approval (US-05). The mock sends marketing only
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
  // The composition of the chosen version, shared by "Skład" and "Partia" (US-07, FR-17).
  const [search, setSearch] = useUrlState(formulaSearch);
  const formula = load.status === "ready" ? load.formula : null;
  const chosen = formula ? chosenVersion(formula, search.version) : undefined;
  const composition = useComposition(number, withWork ? (chosen?.version ?? null) : null);
  const approval = useApproval({
    formula: formula ?? { number, name: "", versions: [] },
    version: chosen,
    user,
    load: composition.load,
    onFormulaChange: (changed) => setLoad({ status: "ready", formula: changed }),
    reloadComposition: composition.retry,
  });

  if (load.status === "ready" && !load.formula) return <NotFound />;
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
            <PageSection
              id="approval"
              title="Zatwierdzanie"
              description={`Stan wersji${chosen ? ` v${chosen.version}` : ""} wybranej w sekcji „Skład”, co blokuje jej zatwierdzenie i działania, które możesz wykonać.`}
            >
              {formula ? <Approval approval={approval} user={user} /> : <LoadingState rows={2} label="Wczytywanie zatwierdzania" />}
            </PageSection>
          ) : null}
          {withWork ? (
            <PageSection id="composition" title="Skład" description="Fazy, surowce i udziały w % w/w z sumą liczoną na bieżąco.">
              {formula ? (
                <Composition
                  formula={formula}
                  user={user}
                  state={composition}
                  onFormulaChange={(changed) => setLoad({ status: "ready", formula: changed })}
                  deviationActions={approval.deviation}
                />
              ) : (
                <LoadingState rows={6} label="Wczytywanie składu" />
              )}
            </PageSection>
          ) : null}
          {withWork ? (
            <PageSection id="batch" title="Partia" description="Masy i koszt wybranej wersji dla wielkości partii; nic nie jest zapisywane.">
              {formula ? (
                <Batch load={composition.load} param={search.batch} onParamChange={(batch) => setSearch({ batch }, { replace: true })} />
              ) : (
                <LoadingState rows={4} label="Wczytywanie partii" />
              )}
            </PageSection>
          ) : null}
          <PageSection id="versions" title="Wersje" description="Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowa wersja.">
            {formula ? <Versions formula={formula} /> : <LoadingState rows={3} label="Wczytywanie receptury" />}
          </PageSection>
          <PageSection id="history" title="Historia" description={`Przebieg zatwierdzania wersji${chosen ? ` v${chosen.version}` : ""}, od najstarszego zdarzenia.`}>
            {chosen ? <History version={chosen} /> : <LoadingState rows={3} label="Wczytywanie historii" />}
          </PageSection>
        </PageSections>
      )}
      {approval.dialogs}
    </PageContainer>
  );
}
