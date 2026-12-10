import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { listIngredients } from "@/api/ingredients";
import { createRawMaterial, getRawMaterial, updateRawMaterial } from "@/api/raw-materials";
import { FormInput, FormPage, FormPageLoading, FormSection, FormSelect, type FormOption, type SubmitResult } from "@/components/blocks/form-page";
import { useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { ErrorState, NotFound } from "@/components/blocks/states";
import { toast } from "@/components/ui/toast";
import { type RawMaterial, type RawMaterialInput, RawMaterialInputSchema } from "@/domain/raw-material";
import { fieldTexts, refusalText } from "@/lib/refusals";
import { inFormulas } from "./labels";

// Add or edit a raw material (US-02 US2; FR-30, BR-15, BR-22). The system gives a new raw
// material its code; the ingredient is picked from the dictionary and is locked once a formula
// uses the raw material. A raw material has no price (CR-002).

/** The form's values: the rules of RawMaterialInputSchema, with a message for an empty ingredient. */
const schema = RawMaterialInputSchema.extend({
  ingredientId: z.string().min(1, "Wybierz składnik ze Słownika INCI"),
});
type Values = z.input<typeof schema>;

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredients: FormOption[]; rawMaterial: RawMaterial | null };

async function save(id: string | undefined, input: RawMaterialInput): Promise<RawMaterial> {
  return id ? updateRawMaterial(id, input) : createRawMaterial(input);
}

export function RawMaterialForm() {
  const { rawMaterialId: id } = useRouteParams();
  const navigateTo = useNavigateTo();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const saved = useRef<RawMaterial | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([listIngredients(), id ? getRawMaterial(id) : Promise.resolve(null)]).then(
      ([ingredients, rawMaterial]) =>
        live && setLoad({ status: "ready", ingredients: ingredients.map((i) => ({ value: i.id, label: i.inciName })), rawMaterial }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const rawMaterial = load.status === "ready" ? load.rawMaterial : null;
  const title = id ? `Edytuj surowiec ${rawMaterial?.rawMaterialCode ?? ""}`.trimEnd() : "Dodaj surowiec";
  const description = id ? undefined : "Kod surowca nada system przy zapisie (kolejny numer S-…).";

  if (load.status === "ready" && id && !load.rawMaterial) return <NotFound />;

  async function onSubmit(values: z.output<typeof schema>): Promise<SubmitResult | void> {
    try {
      saved.current = await save(id, values);
    } catch (error) {
      const fields = fieldTexts(error);
      if (Object.keys(fields).length > 0) return { fieldErrors: fields };
      const refused = refusalText(error);
      // the ingredient's refusals (unknown, locked by a formula line) belong to its field
      if (refused) return { fieldErrors: { ingredientId: refused } };
      throw error;
    }
  }

  function onSuccess() {
    const result = saved.current;
    if (!result) return;
    toast.add({ title: id ? `Zapisano surowiec ${result.rawMaterialCode}` : `Dodano surowiec ${result.rawMaterialCode}`, type: "success" });
    navigateTo(`/raw-materials/${encodeURIComponent(result.id)}`);
  }

  const used = rawMaterial?.usedIn.length ?? 0;
  const defaults: Values = rawMaterial
    ? {
        tradeName: rawMaterial.tradeName,
        functionDesc: rawMaterial.functionDesc,
        supplierName: rawMaterial.supplierName,
        ingredientId: rawMaterial.composition[0]?.ingredientId ?? "",
      }
    : { tradeName: "", functionDesc: "", supplierName: "", ingredientId: "" };

  return (
    <PageContainer width="narrow">
      <PageHeader title={title} description={description} />
      {load.status === "loading" ? (
        <FormPageLoading sections={2} label="Wczytywanie formularza" />
      ) : load.status === "failed" ? (
        <ErrorState
          description="Nie udało się wczytać danych formularza."
          onRetry={() => {
            setLoad({ status: "loading" });
            setAttempt((n) => n + 1);
          }}
        />
      ) : (
        <FormPage schema={schema} defaultValues={defaults} onSubmit={onSubmit} onSuccess={onSuccess} submitLabel={id ? "Zapisz zmiany" : "Dodaj surowiec"} cancelTo="/raw-materials">
          <FormSection title="Surowiec" description="Nazwa handlowa, funkcja w recepturze i dostawca.">
            <FormInput name="tradeName" label="Nazwa handlowa" />
            <FormInput name="functionDesc" label="Funkcja" description="Np. humektant, emolient, konserwant." width="medium" />
            <FormInput name="supplierName" label="Dostawca" width="medium" />
          </FormSection>
          <FormSection title="Skład" description="W pierwszym wydaniu surowiec ma jeden składnik INCI w 100 %.">
            {used > 0 ? (
              // A used raw material keeps its composition (BR-22): the ingredient is text, not a field (UX-ACT-06).
              <dl className="grid gap-1">
                <dt className="font-medium">Składnik INCI</dt>
                <dd>{rawMaterial?.composition[0]?.inciName}</dd>
                <dd className="text-muted-foreground">
                  Surowiec jest użyty {inFormulas(used)}, więc jego składu nie można zmienić. Dla innego składu dodaj nowy surowiec.
                </dd>
              </dl>
            ) : (
              <FormSelect
                name="ingredientId"
                label="Składnik INCI"
                description="Brakującą nazwę dodaje najpierw dział regulatory w Słowniku INCI."
                placeholder="Wybierz składnik"
                options={load.ingredients}
              />
            )}
          </FormSection>
        </FormPage>
      )}
    </PageContainer>
  );
}
