import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { getIngredient, limitImpact, removeLimit, setLimit } from "@/api/ingredients";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { FormInput, FormPage, FormPageLoading, FormRadioGroup, FormSection, type SubmitResult, useFormValue } from "@/components/blocks/form-page";
import { useFormat } from "@/components/blocks/i18n";
import { useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader } from "@/components/blocks/page";
import { ErrorState, NotFound } from "@/components/blocks/states";
import { toast } from "@/components/ui/toast";
import { today } from "@/domain/change";
import { ProductTypeSchema } from "@/domain/formula";
import { decimalText, PositiveSharePercentSchema, thousandthsOf } from "@/domain/decimal";
import { type Ingredient, type Limit, type LimitForm as Form, LimitFormSchema, LimitKindSchema, LimitSourceSchema, sameSlot, verificationDateSchema } from "@/domain/ingredient";
import { fieldTexts, refusalText } from "@/lib/refusals";
import { KIND, percentText, PRODUCT_TYPE } from "@/lib/limit-terms";
import { FORM_TYPE, type FormType } from "./labels";

// Edit one limit of an ingredient (US-02 US4; FR-28, BR-21): a number in % w/w, a text condition,
// not restricted, or missing (removes it), with its source and verification date. Saving a lower
// number asks first; approved formulas stay unchanged (their compliance flag comes with US-04).

const NUMBER = /^\d+([,.]\d{1,3})?$/;

/** The first message of a domain schema for a value, if it refuses it. */
function refusal(schema: z.ZodType, value: unknown): string | undefined {
  const result = schema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

/** The form's text values, checked with the rules of limitInputSchema for the chosen kind of limit. */
function schemaFor(todayIso: string) {
  return z
    .object({
      type: z.enum(["number", "text", "not_restricted", "missing"]),
      value: z.string().trim(),
      text: z.string(),
      source: z.string(),
      verifiedAt: z.string().trim(),
    })
    .superRefine((values, ctx) => {
      const issue = (path: string, message: string | undefined) => message && ctx.addIssue({ code: "custom", path: [path], message });
      if (values.type === "number") {
        const valid = NUMBER.test(values.value) && PositiveSharePercentSchema.safeParse(decimalText(values.value)).success;
        issue("value", valid ? undefined : "Podaj liczbę większą od 0 i nie większą niż 100, do 3 miejsc po przecinku, np. 0,800");
      }
      if (values.type === "text") issue("text", refusal(LimitFormSchema, { limitFormCode: "text", conditionDesc: values.text }));
      if (values.type === "missing") return;
      issue("source", refusal(LimitSourceSchema, values.source));
      issue("verifiedAt", refusal(verificationDateSchema(todayIso), values.verifiedAt));
    });
}
type Values = z.infer<ReturnType<typeof schemaFor>>;

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredient: Ingredient | null };

function defaultsOf(limit: Limit | undefined, todayIso: string): Values {
  const format = (value: string) => {
    const thousandths = thousandthsOf(value);
    return `${Math.floor(thousandths / 1000)},${String(thousandths % 1000).padStart(3, "0")}`;
  };
  return {
    type: limit ? limit.limitFormCode : "number",
    value: limit?.limitFormCode === "number" && limit.maxSharePct ? format(limit.maxSharePct) : "",
    text: limit?.limitFormCode === "text" ? (limit.conditionDesc ?? "") : "",
    source: limit?.sourceDesc ?? "",
    verifiedAt: todayIso,
  };
}

/** The fields that depend on the kind of limit. */
function ValueFields() {
  const type = useFormValue<FormType>("type");
  return (
    <>
      {type === "number" ? <FormInput name="value" label="Maksymalne stężenie (% w/w)" description="Np. 0,800." numeric width="short" /> : null}
      {type === "text" ? <FormInput name="text" label="Warunek" description="Np. wg IFRA albo q.s. do pH 5,0–5,5." /> : null}
      {type !== "missing" ? (
        <>
          <FormInput name="source" label="Źródło" description="Np. CosIng – zał. V, PR-RD-04 pkt 5.1, certyfikat IFRA dostawcy." />
          <FormInput name="verifiedAt" label="Data weryfikacji" description="Np. 2026-09-02 (RRRR-MM-DD); dzisiejsza albo wcześniejsza." width="short" />
        </>
      ) : null}
    </>
  );
}

/** "A", "A i B", "A, B i C": a list in a Polish sentence. */
const listed = (items: readonly string[]) => (items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} i ${items.at(-1)}`);

/** What the confirmation says about the approved formulas a lower limit would flag (spec Clarifications 4a). */
function affectedText(affected: readonly string[] | null): string {
  if (affected === null) return "Nie udało się sprawdzić, których zatwierdzonych receptur dotyczy zmiana; po zapisie zobaczysz to na liście receptur.";
  if (affected.length === 0) return "Żadna zatwierdzona receptura nie stanie się niezgodna z aktualnym limitem.";
  return `Niezgodne z aktualnym limitem będą: ${listed(affected)}.`;
}

export function LimitForm() {
  const params = useRouteParams();
  const kind = LimitKindSchema.safeParse(params.kind);
  const productType = ProductTypeSchema.safeParse(params.productType);
  const id = params.ingredientId ?? "";
  const navigateTo = useNavigateTo();
  const format = useFormat();
  const todayIso = today();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  /** The lower limit asked about, with the approved formulas it would flag (null when they could not be read). */
  const [asking, setAsking] = useState<{ from: string; to: string; affected: string[] | null } | null>(null);
  const answer = useRef<((yes: boolean) => void) | null>(null);

  useEffect(() => {
    let live = true;
    getIngredient(id).then(
      (ingredient) => live && setLoad({ status: "ready", ingredient }),
      () => live && setLoad({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (!kind.success || !productType.success || (load.status === "ready" && !load.ingredient)) return <NotFound />;
  const ingredient = load.status === "ready" ? load.ingredient : null;
  const current = kind.success && productType.success ? ingredient?.limits.find((l) => sameSlot(l, { limitKindCode: kind.data, productTypeCode: productType.data })) : undefined;
  const name = `${KIND[kind.data].label.toLowerCase()} ${PRODUCT_TYPE[productType.data]}`;

  /**
   * Asks before saving a lower number, naming the approved formulas it would make not compliant
   * with the current limit (US-04, spec FR-013); resolves with the answer.
   */
  async function askLower(from: string, to: string): Promise<boolean> {
    let affected: string[] | null = null;
    if (kind.success && productType.success) {
      affected = await limitImpact(id, kind.data, productType.data, { limitFormCode: "number", maxSharePct: to, conditionDesc: null }).then(
        (versions) => versions.map((v) => `${v.formulaNum} v${v.versionSeqNum}`),
        () => null,
      );
    }
    return new Promise((resolve) => {
      answer.current = resolve;
      setAsking({ from, to, affected });
    });
  }

  function reply(yes: boolean) {
    answer.current?.(yes);
    answer.current = null;
    setAsking(null);
  }

  async function onSubmit(values: Values): Promise<SubmitResult | void> {
    if (!kind.success || !productType.success) return;
    try {
      if (values.type === "missing") {
        await removeLimit(id, kind.data, productType.data);
        return;
      }
      const form: Form =
        values.type === "number"
          ? { limitFormCode: "number", maxSharePct: decimalText(values.value), conditionDesc: null }
          : values.type === "text"
            ? { limitFormCode: "text", maxSharePct: null, conditionDesc: values.text.trim() }
            : { limitFormCode: "not_restricted", maxSharePct: null, conditionDesc: null };
      const lower = form.maxSharePct && current?.limitFormCode === "number" && current.maxSharePct && thousandthsOf(form.maxSharePct) < thousandthsOf(current.maxSharePct);
      if (lower && form.maxSharePct && current?.maxSharePct) {
        const yes = await askLower(current.maxSharePct, form.maxSharePct);
        if (!yes) return { formError: "Limit nie został zapisany." };
      }
      await setLimit(id, kind.data, productType.data, { ...form, sourceDesc: values.source, verificationDate: values.verifiedAt });
    } catch (error) {
      // The API's fields by the form's names: the value, the condition, the source and the date.
      const names: Record<string, string> = { maxSharePct: "value", conditionDesc: "text", sourceDesc: "source", verificationDate: "verifiedAt" };
      const fields = Object.fromEntries(Object.entries(fieldTexts(error)).map(([field, text]) => [names[field] ?? field, text]));
      if (Object.keys(fields).length > 0) return { fieldErrors: fields };
      const refused = refusalText(error);
      if (refused) return { formError: refused };
      throw error;
    }
  }

  function onSuccess() {
    toast.add({ title: `Zapisano limit: ${name}`, type: "success" });
    navigateTo(`/ingredients/${encodeURIComponent(id)}`);
  }

  return (
    <PageContainer width="narrow">
      <PageHeader title={ingredient ? `${ingredient.inciName}: limit ${name}` : `Limit ${name}`} description="Limit zmienia tylko dział regulatory. Zatwierdzone receptury pozostają bez zmian." />
      {load.status === "loading" ? (
        <FormPageLoading sections={2} label="Wczytywanie limitu" />
      ) : load.status === "failed" ? (
        <ErrorState
          description="Nie udało się wczytać składnika."
          onRetry={() => {
            setLoad({ status: "loading" });
            setAttempt((n) => n + 1);
          }}
        />
      ) : (
        <FormPage schema={schemaFor(todayIso)} defaultValues={defaultsOf(current, todayIso)} onSubmit={onSubmit} onSuccess={onSuccess} submitLabel="Zapisz limit" cancelTo="/ingredients">
          <FormSection title="Rodzaj limitu" description="Liczba jest sprawdzana automatycznie; warunek opisowy i „brak danych” wymagają potwierdzenia przy zatwierdzaniu receptury.">
            <FormRadioGroup
              name="type"
              label="Rodzaj"
              options={(Object.keys(FORM_TYPE) as FormType[]).map((type) => ({ value: type, label: FORM_TYPE[type].label, description: FORM_TYPE[type].description }))}
            />
          </FormSection>
          <FormSection title="Wartość i źródło" description="Skąd pochodzi limit i kiedy go sprawdzono.">
            <ValueFields />
          </FormSection>
        </FormPage>
      )}
      <ConfirmDialog
        open={asking !== null}
        onOpenChange={(open) => (open ? undefined : reply(false))}
        title={`Obniżyć limit ${name}?`}
        description={
          asking
            ? `Limit zmieni się z ${percentText(format, asking.from)} na ${percentText(format, asking.to)}. Zatwierdzone receptury pozostaną bez zmian. ${affectedText(asking.affected)}`
            : ""
        }
        confirmLabel="Obniż limit"
        onConfirm={() => reply(true)}
      />
    </PageContainer>
  );
}
