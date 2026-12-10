import { useEffect, useRef, useState } from "react";
import { createIngredient, getIngredient, renameIngredient } from "@/api/ingredients";
import { FormInput, FormPage, FormPageLoading, FormSection, type SubmitResult } from "@/components/blocks/form-page";
import { useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { ErrorState, NotFound } from "@/components/blocks/states";
import { toast } from "@/components/ui/toast";
import { type Ingredient, type IngredientInput, IngredientInputSchema } from "@/domain/ingredient";
import { fieldTexts, refusalText } from "@/lib/refusals";

// Add an ingredient or correct its INCI name (US-02 US4; FR-28, BR-23). A new ingredient starts
// with every limit missing; a name can change only while no raw material consists of it.

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredient: Ingredient | null };

export function IngredientForm() {
  const { ingredientId: id } = useRouteParams();
  const navigateTo = useNavigateTo();
  const [load, setLoad] = useState<Load>(id ? { status: "loading" } : { status: "ready", ingredient: null });
  const [attempt, setAttempt] = useState(0);
  const saved = useRef<Ingredient | null>(null);

  useEffect(() => {
    if (!id) return;
    let live = true;
    getIngredient(id).then(
      (ingredient) => live && setLoad({ status: "ready", ingredient }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (id && load.status === "ready" && !load.ingredient) return <NotFound />;
  const ingredient = load.status === "ready" ? load.ingredient : null;

  async function onSubmit(values: IngredientInput): Promise<SubmitResult | void> {
    try {
      saved.current = id ? await renameIngredient(id, values) : await createIngredient(values);
    } catch (error) {
      const fields = fieldTexts(error);
      if (Object.keys(fields).length > 0) return { fieldErrors: fields };
      const refused = refusalText(error, { "ingredient-in-use": "Składnik jest w składzie surowców, więc jego nazwy nie można zmienić." });
      if (refused) return { fieldErrors: { inciName: refused } };
      throw error;
    }
  }

  function onSuccess() {
    const result = saved.current;
    if (!result) return;
    toast.add({ title: id ? `Zmieniono nazwę na ${result.inciName}` : `Dodano składnik ${result.inciName}`, type: "success" });
    navigateTo(`/ingredients/${encodeURIComponent(result.id)}`);
  }

  return (
    <PageContainer width="narrow">
      <PageHeader
        title={id ? "Zmień nazwę składnika" : "Dodaj składnik"}
        description={id ? "Nazwę można zmienić, dopóki żaden surowiec nie ma tego składnika." : "Nowy składnik zaczyna z limitami „brak danych”."}
      />
      {load.status === "loading" ? (
        <FormPageLoading sections={1} label="Wczytywanie składnika" />
      ) : load.status === "failed" ? (
        <ErrorState
          description="Nie udało się wczytać składnika."
          onRetry={() => {
            setLoad({ status: "loading" });
            setAttempt((n) => n + 1);
          }}
        />
      ) : (
        <FormPage
          schema={IngredientInputSchema}
          defaultValues={{ inciName: ingredient?.inciName ?? "" }}
          onSubmit={onSubmit}
          onSuccess={onSuccess}
          submitLabel={id ? "Zapisz nazwę" : "Dodaj składnik"}
          cancelTo="/ingredients"
        >
          <FormSection title="Składnik" description="Nazwa INCI tak, jak ją zapisuje dział regulatory.">
            <FormInput name="inciName" label="Nazwa INCI" description="Np. Panthenol. Nazwa nie może powtarzać istniejącej (bez względu na wielkość liter)." />
          </FormSection>
        </FormPage>
      )}
    </PageContainer>
  );
}
