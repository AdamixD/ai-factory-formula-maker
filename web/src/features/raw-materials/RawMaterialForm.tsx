import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { refusalOf } from "@/api/client";
import { listIngredients } from "@/api/ingredients";
import { createRawMaterial, getRawMaterial, updateRawMaterial } from "@/api/raw-materials";
import { FormInput, FormPage, FormPageLoading, FormSection, FormSelect, type FormOption, type SubmitResult } from "@/components/blocks/form-page";
import { useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { ErrorState, NotFound } from "@/components/blocks/states";
import { toast } from "@/components/ui/toast";
import { PriceSchema, type RawMaterialDetails, type RawMaterialInput, RawMaterialInputSchema } from "@/domain/raw-material";
import { inFormulas } from "./labels";

// Add or edit a raw material (US-02 US2; FR-02, BR-15, BR-22). The system gives a new raw
// material its code and sets the price date when the price changes; the ingredient is picked from
// the dictionary and is locked once a formula uses the raw material.

/**
 * The form's values: the rules of RawMaterialInputSchema, with the price typed as Polish text
 * ("7,80") and saved as a number.
 */
const schema = RawMaterialInputSchema.extend({
  price: z
    .string()
    .trim()
    .regex(/^\d+([,.]\d{1,2})?$/, "Podaj cenę w PLN/kg z najwyżej 2 miejscami po przecinku, np. 7,80")
    .transform((value) => Number(value.replace(",", ".")))
    .pipe(PriceSchema),
  ingredientId: z.string().min(1, "Wybierz składnik ze Słownika INCI"),
});
type Values = z.input<typeof schema>;

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredients: FormOption[]; rawMaterial: RawMaterialDetails | null };

const priceText = (price: number) => price.toFixed(2).replace(".", ",");

async function save(code: string | undefined, input: RawMaterialInput): Promise<RawMaterialDetails> {
  return code ? updateRawMaterial(code, input) : createRawMaterial(input);
}

export function RawMaterialForm() {
  const { code } = useRouteParams();
  const navigateTo = useNavigateTo();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const saved = useRef<RawMaterialDetails | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([listIngredients(), code ? getRawMaterial(code) : Promise.resolve(null)]).then(
      ([ingredients, rawMaterial]) =>
        live && setLoad({ status: "ready", ingredients: ingredients.map((i) => ({ value: i.id, label: i.inci })), rawMaterial }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [code, attempt]);

  const title = code ? `Edytuj surowiec ${code}` : "Dodaj surowiec";
  const description = code ? "Zmiana ceny ustawia dzisiejszą datę ceny." : "Kod surowca nada system przy zapisie (kolejny numer S-…).";

  if (load.status === "ready" && code && !load.rawMaterial) return <NotFound />;

  async function onSubmit(values: z.output<typeof schema>): Promise<SubmitResult | void> {
    try {
      saved.current = await save(code, values);
    } catch (error) {
      const refusal = refusalOf(error);
      if (refusal?.field && refusal.message) return { fieldErrors: { [refusal.field]: refusal.message } };
      if (refusal?.message) return { formError: refusal.message };
      throw error;
    }
  }

  function onSuccess() {
    const result = saved.current;
    if (!result) return;
    toast.add({ title: code ? `Zapisano surowiec ${result.code}` : `Dodano surowiec ${result.code}`, type: "success" });
    navigateTo(`/raw-materials/${encodeURIComponent(result.code)}`);
  }

  const rawMaterial = load.status === "ready" ? load.rawMaterial : null;
  const used = rawMaterial?.usedIn.length ?? 0;
  const defaults: Values = rawMaterial
    ? {
        tradeName: rawMaterial.tradeName,
        function: rawMaterial.function,
        supplier: rawMaterial.supplier,
        price: priceText(rawMaterial.price),
        ingredientId: rawMaterial.composition[0]?.ingredientId ?? "",
      }
    : { tradeName: "", function: "", supplier: "", price: "", ingredientId: "" };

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
        <FormPage schema={schema} defaultValues={defaults} onSubmit={onSubmit} onSuccess={onSuccess} submitLabel={code ? "Zapisz zmiany" : "Dodaj surowiec"} cancelTo="/raw-materials">
          <FormSection title="Surowiec" description="Nazwa handlowa, funkcja w recepturze i dostawca.">
            <FormInput name="tradeName" label="Nazwa handlowa" />
            <FormInput name="function" label="Funkcja" description="Np. humektant, emolient, konserwant." width="medium" />
            <FormInput name="supplier" label="Dostawca" width="medium" />
          </FormSection>
          <FormSection title="Cena i skład" description="W pierwszym wydaniu surowiec ma jeden składnik INCI w 100 %.">
            <FormInput name="price" label="Cena PLN/kg" description="Np. 7,80." numeric width="short" />
            {used > 0 ? (
              // A used raw material keeps its composition (BR-22): the ingredient is text, not a field (UX-ACT-06).
              <dl className="grid gap-1">
                <dt className="font-medium">Składnik INCI</dt>
                <dd>{rawMaterial?.composition[0]?.inci}</dd>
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
