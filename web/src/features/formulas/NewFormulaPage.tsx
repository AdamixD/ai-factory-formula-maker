import { useRef } from "react";
import { z } from "zod";
import { createFormula } from "@/api/formulas";
import { FormInput, FormPage, FormRadioGroup, FormSection, type SubmitResult } from "@/components/blocks/form-page";
import { useNavigateTo } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { toast } from "@/components/ui/toast";
import { type Formula, FormulaInputSchema, PRODUCT_TYPES } from "@/domain/formula";
import { fieldTexts, numberTaken, refusalText } from "@/lib/refusals";
import { PRODUCT_TYPE_TERM } from "./labels";

// "Nowa receptura" (US-03 US3; FR-06, BR-12): the technologist types the number in the
// department's format; the system creates draft version 1 with phases A, B and C and opens it.

/** The domain's rules, with the product type's message in Polish when none is chosen. */
const schema = FormulaInputSchema.extend({ productTypeCode: z.enum(PRODUCT_TYPES, { error: "Wybierz typ produktu" }) });

const PRODUCT_TYPE_OPTIONS = PRODUCT_TYPES.map((type) => ({
  value: type,
  label: PRODUCT_TYPE_TERM[type],
  description: type === "leave_on" ? "Produkt pozostawiany na skórze, np. krem, serum." : "Produkt spłukiwany, np. szampon, żel myjący.",
}));

export function NewFormulaPage() {
  const navigateTo = useNavigateTo();
  const created = useRef<Formula | null>(null);

  async function onSubmit(values: z.output<typeof schema>): Promise<SubmitResult | void> {
    try {
      created.current = await createFormula(values);
    } catch (error) {
      const fields = fieldTexts(error);
      if (Object.keys(fields).length > 0) return { fieldErrors: fields };
      const refused = refusalText(error, { "formula-number-taken": numberTaken(values.formulaNum) });
      if (refused) return { fieldErrors: { formulaNum: refused } };
      throw error;
    }
  }

  function onSuccess() {
    const formula = created.current;
    if (!formula) return;
    toast.add({ title: `Utworzono recepturę ${formula.formulaNum}`, description: "Wersja robocza v1 z fazami A, B i C.", type: "success" });
    navigateTo(`/formulas/${encodeURIComponent(formula.id)}`);
  }

  return (
    <PageContainer width="narrow">
      <PageHeader title="Nowa receptura" description="System utworzy wersję roboczą v1 z fazami A (wodna), B (olejowa) i C (chłodzenia)." />
      <FormPage schema={schema} defaultValues={{ formulaNum: "", formulaName: "" }} onSubmit={onSubmit} onSuccess={onSuccess} submitLabel="Utwórz recepturę" cancelTo="/formulas">
        <FormSection title="Receptura" description="Numeru receptury nie można później zmienić.">
          <FormInput name="formulaNum" label="Numer receptury" description="Litery, myślnik i cyfry, np. KN-08." width="short" />
          <FormInput name="formulaName" label="Nazwa" description="Np. Krem pod oczy." />
          <FormRadioGroup name="productTypeCode" label="Typ produktu" options={PRODUCT_TYPE_OPTIONS} />
        </FormSection>
      </FormPage>
    </PageContainer>
  );
}
