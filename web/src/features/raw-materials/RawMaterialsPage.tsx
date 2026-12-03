import { PackageIcon, PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { listRawMaterials } from "@/api/raw-materials";
import { DataTable, type DataTableFilter } from "@/components/blocks/data-table";
import { ButtonLink, useUrlState } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState } from "@/components/blocks/states";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { type RawMaterialRow, rawMaterialColumns, rowOf } from "./columns";
import { STATE } from "./labels";
import { rawMaterialsSearch } from "./search";

// "Surowce" (US-02 US1; FR-02, FR-04): the raw material catalogue. Without a choice in the "Stan"
// filter the list shows the active raw materials only (US-02 grilling); choosing "Nieaktywny" or
// both shows the others.

const getRowId = (row: RawMaterialRow) => row.code;
const rowLabel = (row: RawMaterialRow) => `${row.code} ${row.tradeName}`;
const searchText = (row: RawMaterialRow) => `${row.code} ${row.tradeName} ${row.inci}`;
const stateFilter: DataTableFilter = { title: "Stan", options: [{ value: "active", label: STATE.active.label }, { value: "inactive", label: STATE.inactive.label }] };

export function RawMaterialsPage() {
  const { user } = useSession();
  const canEdit = user ? can(user.role, "rawMaterials.edit") : false;
  const [search] = useUrlState(rawMaterialsSearch);
  const [rows, setRows] = useState<RawMaterialRow[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    listRawMaterials().then(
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

  const showAll = search.state.length > 0;
  const data = useMemo(() => (rows && !showAll ? rows.filter((row) => row.state === "active") : rows), [rows, showAll]);
  // The suppliers come with the data; while it loads, the ones in the address stay offered, so
  // the table does not drop them from a copied link.
  const chosen = search.supplier.join("\u0000");
  const suppliers = useMemo(
    () => [...new Set([...(rows ?? []).map((row) => row.supplier), ...(chosen ? chosen.split("\u0000") : [])])].sort((a, b) => a.localeCompare(b, "pl")),
    [rows, chosen],
  );
  const filters = useMemo(
    () => ({ state: stateFilter, supplier: { title: "Dostawca", options: suppliers.map((supplier) => ({ value: supplier, label: supplier })) } }),
    [suppliers],
  );

  return (
    <PageContainer>
      <PageHeader
        title="Surowce"
        description="Katalog surowców handlowych z ceną i składem INCI. Bez wyboru w filtrze „Stan” lista pokazuje surowce aktywne."
        actions={
          canEdit ? (
            <ButtonLink to="/raw-materials/new">
              <PlusIcon data-icon="inline-start" aria-hidden />
              Dodaj surowiec
            </ButtonLink>
          ) : null
        }
      />
      <DataTable
        mode="client"
        label="Surowce"
        data={data}
        error={failed}
        onRetry={retry}
        columns={rawMaterialColumns}
        search={rawMaterialsSearch}
        searchPlaceholder="Szukaj po kodzie, nazwie lub INCI"
        searchText={searchText}
        getRowId={getRowId}
        rowLabel={rowLabel}
        filters={filters}
        empty={
          <EmptyState
            icon={<PackageIcon />}
            title="Katalog surowców jest pusty"
            description={canEdit ? "Dodaj pierwszy surowiec przyciskiem „Dodaj surowiec”." : "Surowce dodane przez senior technologa pojawią się tutaj."}
          />
        }
      />
    </PageContainer>
  );
}
