import { FlaskConicalIcon, PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { listFormulas } from "@/api/formulas";
import { DataTable, type DataTableFilter } from "@/components/blocks/data-table";
import { ButtonLink } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState } from "@/components/blocks/states";
import { PRODUCT_TYPES } from "@/domain/formula";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { type FormulaRow, formulaColumns, rowOf } from "./columns";
import { CURRENT_STATUS, DEVIATION_STATUS, options, WORK_STATUS } from "./labels";
import { formulasSearch } from "./search";

// The formula list (US-01; FR-05, FR-21, FR-25): every formula the signed-in person may see,
// with the version in force and, for R&D and regulatory, the version in progress. Technologists
// and senior technologists create a formula from here (US-03; FR-06), also from the empty list.

const getRowId = (row: FormulaRow) => row.number;
const rowLabel = (row: FormulaRow) => row.number;
const searchText = (row: FormulaRow) => `${row.number} ${row.name}`;

const productType: DataTableFilter = { title: "Typ produktu", options: PRODUCT_TYPES.map((type) => ({ value: type, label: type })) };
const current: DataTableFilter = { title: "Wersja obowiązująca", options: options(CURRENT_STATUS) };
const work: DataTableFilter = { title: "W toku", options: options(WORK_STATUS) };
const deviation: DataTableFilter = { title: "Odstępstwo", options: options(DEVIATION_STATUS) };

type Filter = (typeof formulasSearch.filters)[number];

// Marketing has no "W toku" or "Odstępstwo" column and no filter for them; the table drops a filter value from
// the address that no filter offers.
const FILTERS: Record<"withWork" | "approvedOnly", Record<Filter, DataTableFilter>> = {
  withWork: { current, work, deviation, productType },
  approvedOnly: { current, productType } as Record<Filter, DataTableFilter>,
};

/** The page's primary action; the empty list repeats it as a secondary one (UX-ACT-01). */
function NewFormula({ variant = "default" }: { variant?: "default" | "outline" }) {
  return (
    <ButtonLink to="/formulas/new" variant={variant}>
      <PlusIcon data-icon="inline-start" aria-hidden />
      Nowa receptura
    </ButtonLink>
  );
}

export function FormulasPage() {
  const { user } = useSession();
  const withWork = user ? can(user.role, "formulas.viewWork") : false;
  const mayCreate = user ? can(user.role, "formulas.edit") : false;
  const [rows, setRows] = useState<FormulaRow[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    listFormulas().then(
      (summaries) => live && setRows(summaries.map(rowOf)),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  function retry() {
    setFailed(false);
    setRows(undefined);
    setAttempt((n) => n + 1);
  }

  const columns = useMemo(() => formulaColumns({ withWork }), [withWork]);

  return (
    <PageContainer>
      <PageHeader
        title="Receptury"
        description={
          withWork
            ? "Wszystkie receptury działu R&D: wersja obowiązująca i wersja, nad którą trwa praca."
            : "Zatwierdzone receptury z wersją obowiązującą i datą jej zatwierdzenia."
        }
        actions={mayCreate ? <NewFormula /> : undefined}
      />
      <DataTable
        mode="client"
        label="Receptury"
        data={rows}
        error={failed}
        onRetry={retry}
        columns={columns}
        search={formulasSearch}
        searchPlaceholder="Szukaj po numerze lub nazwie"
        searchText={searchText}
        getRowId={getRowId}
        rowLabel={rowLabel}
        filters={withWork ? FILTERS.withWork : FILTERS.approvedOnly}
        empty={
          <EmptyState
            icon={<FlaskConicalIcon />}
            title="Nie ma jeszcze receptur"
            description={
              withWork ? "Receptury utworzone przez technologów pojawią się tutaj." : "Receptury pojawią się tutaj, gdy zostaną zatwierdzone."
            }
            action={mayCreate ? <NewFormula variant="outline" /> : undefined}
          />
        }
      />
    </PageContainer>
  );
}
