import { BookOpenIcon, PlusIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { listIngredients } from "@/api/ingredients";
import { DataTable, type DataTableFilter } from "@/components/blocks/data-table";
import { ButtonLink } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { EmptyState } from "@/components/blocks/states";
import { can } from "@/domain/user";
import { useSession } from "@/lib/session-context";
import { type IngredientRow, ingredientColumns, rowOf } from "./columns";
import { TO_VERIFY } from "./labels";
import { ingredientsSearch } from "./search";

// "Słownik INCI" (US-02 US3; FR-28): every ingredient with the limit that applies to leave-on and
// to rinse-off products, and what waits for regulatory ("Do weryfikacji").

const getRowId = (row: IngredientRow) => row.id;
const rowLabel = (row: IngredientRow) => row.inci;
const searchText = (row: IngredientRow) => row.inci;
const filters: Record<"verify", DataTableFilter> = {
  verify: { title: "Weryfikacja", options: [{ value: "to-verify", label: TO_VERIFY }, { value: "verified", label: "Zweryfikowane" }] },
};

export function IngredientsPage() {
  const { user } = useSession();
  const canEdit = user ? can(user.role, "ingredients.edit") : false;
  const [rows, setRows] = useState<IngredientRow[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    listIngredients().then(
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

  return (
    <PageContainer>
      <PageHeader
        title="Słownik INCI"
        description="Składniki z limitem obowiązującym dla leave-on i rinse-off: niższy z limitu prawnego i wewnętrznego."
        actions={
          canEdit ? (
            <ButtonLink to="/ingredients/new">
              <PlusIcon data-icon="inline-start" aria-hidden />
              Dodaj składnik
            </ButtonLink>
          ) : null
        }
      />
      <DataTable
        mode="client"
        label="Słownik INCI"
        data={rows}
        error={failed}
        onRetry={retry}
        columns={ingredientColumns}
        search={ingredientsSearch}
        searchPlaceholder="Szukaj po nazwie INCI"
        searchText={searchText}
        getRowId={getRowId}
        rowLabel={rowLabel}
        filters={filters}
        empty={
          <EmptyState
            icon={<BookOpenIcon />}
            title="Słownik INCI jest pusty"
            description={canEdit ? "Dodaj pierwszy składnik przyciskiem „Dodaj składnik”." : "Składniki dodane przez dział regulatory pojawią się tutaj."}
          />
        }
      />
    </PageContainer>
  );
}
