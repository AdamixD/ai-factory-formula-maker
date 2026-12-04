import { useEffect, useState } from "react";
import { getFormula } from "@/api/formulas";
import { useNavigateTo, useRouteParams, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { type Formula, versionKey, versionName } from "@/domain/formula";
import { mayHaveSheet } from "@/domain/sheet";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { Approval } from "./Approval";
import { Batch } from "./Batch";
import { Composition } from "./Composition";
import { History } from "./History";
import { InciList } from "./InciList";
import { formulaSearch, paramKey, versionParam } from "./search";
import { useApproval } from "./useApproval";
import { useComposition } from "./useComposition";
import { chosenVersion } from "./versions";
import { VersionsTable } from "./VersionsTable";

// "Szczegóły receptury" (US-01, US-03, US-04, US-06): the formula's header, its composition ("Skład",
// edited by the author of a draft, with the limit check) and its version history with each
// version's product type, newest first; "Partia" scales the chosen version to a batch (US-07);
// "Zatwierdzanie" above "Skład" and "Historia" at the end carry its approval (US-05). The mock sends marketing only
// versions that were approved, and no composition, only their INCI names (US-08). "Wersje" chooses
// the version, compares two and starts a variant (US-06), and copies the version shown into a new
// formula; "Zatwierdzanie" also takes over and discards a draft variant (US-09). "Partia" opens the
// formula sheet of an approved version, and marketing sees "Skład INCI" first (US-08).

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; formula: Formula | null };

export function FormulaPage() {
  const { number = "" } = useRouteParams();
  const { user } = useSession();
  const navigateTo = useNavigateTo();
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
  const chosen = formula ? chosenVersion(formula, paramKey(search.version), user?.id ?? null) : undefined;
  const chosenKey = chosen ? versionKey(chosen) : null;
  const chosenName = chosen ? versionName(chosen) : "";
  const composition = useComposition(number, withWork ? chosenKey : null);
  const approval = useApproval({
    formula: formula ?? { number, name: "", versions: [] },
    version: chosen,
    user,
    load: composition.load,
    onFormulaChange: (changed) => setLoad({ status: "ready", formula: changed }),
    reloadComposition: composition.retry,
    // After a discard the page shows the version it opens with; a discarded formula leaves for the list (US-09, FR-35).
    onDiscarded: (changed) => {
      if (!changed) {
        navigateTo("/formulas");
        return;
      }
      setLoad({ status: "ready", formula: changed });
      setSearch({ version: "" });
    },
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
          {!withWork ? (
            <PageSection
              id="inci"
              title="Skład INCI"
              description={`Składniki wersji${chosen ? ` ${chosenName}` : ""} od największego udziału, jak na opakowaniu; bez udziałów.`}
            >
              {formula && chosenKey ? (
                <InciList key={`${number}/${chosenKey}`} number={number} version={chosenKey} superseded={chosen?.state === "superseded"} />
              ) : (
                <LoadingState rows={2} label="Wczytywanie składu INCI" />
              )}
            </PageSection>
          ) : null}
          {withWork ? (
            <PageSection
              id="approval"
              title="Zatwierdzanie"
              description={`Stan wersji${chosen ? ` ${chosenName}` : ""} wybranej w sekcji „Skład” lub „Wersje”, co blokuje jej zatwierdzenie i działania, które możesz wykonać.`}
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
            <PageSection id="batch" title="Partia" description="Masy wybranej wersji dla wielkości partii; nic nie jest zapisywane.">
              {formula ? (
                <Batch
                  load={composition.load}
                  name={chosenName}
                  param={search.batch}
                  onParamChange={(batch) => setSearch({ batch }, { replace: true })}
                  sheet={chosenKey && mayHaveSheet(chosen) ? { number, version: versionParam(chosenKey) } : null}
                />
              ) : (
                <LoadingState rows={4} label="Wczytywanie partii" />
              )}
            </PageSection>
          ) : null}
          <PageSection
            id="versions"
            title="Wersje"
            description={
              withWork
                ? "Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowy wariant."
                : "Od najnowszej. Zatwierdzonej wersji nie można już zmienić; zmiana to nowa wersja."
            }
          >
            {formula ? (
              <VersionsTable
                formula={formula}
                user={user}
                withWork={withWork}
                chosen={chosenKey}
                onChoose={(key) => setSearch({ version: versionParam(key) })}
                onCreated={(changed, key) => {
                  setLoad({ status: "ready", formula: changed });
                  setSearch({ version: versionParam(key) });
                }}
              />
            ) : (
              <LoadingState rows={3} label="Wczytywanie receptury" />
            )}
          </PageSection>
          <PageSection id="history" title="Historia" description={`Przebieg wersji${chosen ? ` ${chosenName}` : ""}, od najstarszego zdarzenia.`}>
            {chosen && formula ? <History version={chosen} formula={formula} /> : <LoadingState rows={3} label="Wczytywanie historii" />}
          </PageSection>
        </PageSections>
      )}
      {approval.dialogs}
    </PageContainer>
  );
}
