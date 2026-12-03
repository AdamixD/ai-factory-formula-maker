import { CheckIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { refusalOf } from "@/api/client";
import { confirmLimit, deleteIngredient, getIngredient } from "@/api/ingredients";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { PRODUCT_TYPES, type ProductType } from "@/domain/formula";
import { effectiveLimit, type IngredientDetails, LIMIT_KINDS, type LimitKind } from "@/domain/ingredient";
import { can } from "@/domain/user";
import { changedBy } from "@/lib/changed";
import { useSession } from "@/lib/session-context";
import { KIND, PRODUCT_TYPE } from "./labels";
import { EffectiveLimitText, LimitFormText } from "./LimitText";

// The details of an ingredient (US-02 US3, US4; FR-28, BR-21, BR-23): its four limits (legal and
// internal for leave-on and rinse-off) with source, verification date and last change, the limit
// that applies to each product type and the raw materials that consist of it. Regulatory edits
// and confirms limits, renames and deletes the ingredient while no raw material uses it.

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredient: IngredientDetails | null };

const SLOTS: Array<{ productType: ProductType; kind: LimitKind }> = PRODUCT_TYPES.flatMap((productType) => LIMIT_KINDS.map((kind) => ({ productType, kind })));

function Row({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-3 sm:gap-4">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="sm:col-span-2">{children}</dd>
    </div>
  );
}

function Limits({ ingredient, canEdit, onConfirm }: { ingredient: IngredientDetails; canEdit: boolean; onConfirm: (kind: LimitKind, productType: ProductType) => void }) {
  const format = useFormat();
  return (
    <Table aria-label={`Limity składnika ${ingredient.inci}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Typ produktu</TableHead>
          <TableHead>Rodzaj</TableHead>
          <TableHead>Limit</TableHead>
          <TableHead>Źródło</TableHead>
          <TableHead>Weryfikacja</TableHead>
          <TableHead>Ostatnia zmiana</TableHead>
          {canEdit ? <TableHead>Akcje</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {SLOTS.map(({ productType, kind }) => {
          const limit = ingredient.limits.find((l) => l.kind === kind && l.productType === productType);
          const name = `${KIND[kind].label.toLowerCase()} ${PRODUCT_TYPE[productType]}`;
          return (
            <TableRow key={`${kind}-${productType}`}>
              <TableCell>{PRODUCT_TYPE[productType]}</TableCell>
              <TableCell>{KIND[kind].label}</TableCell>
              <TableCell>
                <LimitFormText form={limit?.form ?? null} />
              </TableCell>
              <TableCell className="text-muted-foreground">{limit?.source ?? "–"}</TableCell>
              <TableCell className="tabular-nums">
                {limit ? limit.verifiedAt ? format.date(limit.verifiedAt, "medium") : <StatusBadge label="niezweryfikowany" tone="warning" /> : "–"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {limit ? (
                  <span className="grid">
                    <span>{changedBy(limit.changed)}</span>
                    <span className="tabular-nums">{format.dateTime(limit.changed.at)}</span>
                  </span>
                ) : (
                  "–"
                )}
              </TableCell>
              {canEdit ? (
                <TableCell>
                  <span className="flex flex-wrap gap-2">
                    <Link
                      to="/ingredients/$id/limits/$kind/$productType"
                      params={{ id: ingredient.id, kind, productType }}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                      aria-label={`Edytuj limit ${name}`}
                    >
                      <PencilIcon data-icon="inline-start" aria-hidden />
                      Edytuj
                    </Link>
                    {limit ? (
                      <Button variant="ghost" size="sm" aria-label={`Potwierdź aktualność: limit ${name}`} onClick={() => onConfirm(kind, productType)}>
                        <CheckIcon data-icon="inline-start" aria-hidden />
                        Potwierdź aktualność
                      </Button>
                    ) : null}
                  </span>
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function RawMaterials({ ingredient }: { ingredient: IngredientDetails }) {
  if (ingredient.rawMaterials.length === 0) return <p className="text-muted-foreground">Żaden surowiec nie ma tego składnika.</p>;
  return (
    <ul className="grid gap-2">
      {ingredient.rawMaterials.map((r) => (
        <li key={r.code} className="flex flex-wrap items-center gap-2">
          <Link to="/raw-materials/$code" params={{ code: r.code }} className="font-mono font-medium underline-offset-4 hover:underline">
            {r.code}
          </Link>
          <span>{r.tradeName}</span>
          {r.active ? null : <StatusBadge label="Nieaktywny" tone="neutral" />}
        </li>
      ))}
    </ul>
  );
}

export function IngredientPage() {
  const { id = "" } = useRouteParams();
  const { user } = useSession();
  const canEdit = user ? can(user.role, "ingredients.edit") : false;
  const navigateTo = useNavigateTo();
  const format = useFormat();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState(false);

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

  const retry = () => {
    setLoad({ status: "loading" });
    setAttempt((n) => n + 1);
  };
  if (load.status === "ready" && !load.ingredient) return <NotFound />;
  const ingredient = load.status === "ready" ? load.ingredient : null;
  const used = ingredient?.rawMaterials.length ?? 0;

  async function confirm(kind: LimitKind, productType: ProductType) {
    try {
      const updated = await confirmLimit(id, kind, productType);
      setLoad({ status: "ready", ingredient: updated });
      toast.add({ title: `Potwierdzono aktualność limitu: ${KIND[kind].label.toLowerCase()} ${PRODUCT_TYPE[productType]}`, type: "success" });
    } catch {
      toast.add({ title: "Nie udało się potwierdzić limitu. Spróbuj ponownie.", type: "error" });
    }
  }

  async function remove() {
    try {
      await deleteIngredient(id);
    } catch (error) {
      const refusal = refusalOf(error);
      if (refusal?.message) toast.add({ title: refusal.message, type: "error" });
      throw error;
    }
    toast.add({ title: `Usunięto składnik ${ingredient?.inci ?? ""}`, type: "success" });
    navigateTo("/ingredients");
  }

  const actions =
    canEdit && ingredient ? (
      <div className="flex flex-wrap gap-2">
        {used > 0 ? (
          <Button variant="outline" disabled aria-describedby="ingredient-locked">
            <PencilIcon data-icon="inline-start" aria-hidden />
            Zmień nazwę
          </Button>
        ) : (
          <Link to="/ingredients/$id/edit" params={{ id }} className={buttonVariants({ variant: "outline" })}>
            <PencilIcon data-icon="inline-start" aria-hidden />
            Zmień nazwę
          </Link>
        )}
        <Button variant="outline" disabled={used > 0} aria-describedby={used > 0 ? "ingredient-locked" : undefined} onClick={() => setDeleting(true)}>
          <Trash2Icon data-icon="inline-start" aria-hidden />
          Usuń
        </Button>
      </div>
    ) : null;

  return (
    <PageContainer>
      <PageHeader title={ingredient ? ingredient.inci : "Składnik INCI"} description="Składnik Słownika INCI z limitami prawnymi i wewnętrznymi." actions={actions} />
      {canEdit && used > 0 ? (
        <p id="ingredient-locked" className="text-muted-foreground">
          Nazwy nie można zmienić ani usunąć składnika, bo jest w składzie {used === 1 ? "1 surowca" : `${used} surowców`}.
        </p>
      ) : null}
      <PageSections>
        <PageSection id="effective" title="Obowiązujący limit" description="Niższy z limitu prawnego i wewnętrznego dla każdego typu produktu.">
          {ingredient ? (
            <dl className="grid gap-3">
              {PRODUCT_TYPES.map((type) => (
                <Row key={type} term={PRODUCT_TYPE[type]}>
                  <EffectiveLimitText limit={effectiveLimit(ingredient.limits, type)} />
                </Row>
              ))}
              <Row term="Ostatnia zmiana">
                {changedBy(ingredient.changed)} · <span className="tabular-nums">{format.dateTime(ingredient.changed.at)}</span>
              </Row>
            </dl>
          ) : load.status === "failed" ? (
            <ErrorState description="Nie udało się wczytać składnika." onRetry={retry} />
          ) : (
            <LoadingState rows={2} label="Wczytywanie składnika" />
          )}
        </PageSection>
        <PageSection id="limits" title="Limity" description="Prawny i wewnętrzny dla leave-on i rinse-off, ze źródłem i datą weryfikacji.">
          {ingredient ? <Limits ingredient={ingredient} canEdit={canEdit} onConfirm={confirm} /> : <LoadingState rows={4} label="Wczytywanie limitów" />}
        </PageSection>
        <PageSection id="raw-materials" title="Surowce" description="Surowce, w których składzie jest ten składnik.">
          {ingredient ? <RawMaterials ingredient={ingredient} /> : <LoadingState rows={1} label="Wczytywanie surowców" />}
        </PageSection>
      </PageSections>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Usunąć składnik ${ingredient?.inci ?? ""}?`}
        description="Składnik zniknie ze Słownika INCI razem z jego limitami. Tego nie można cofnąć."
        confirmLabel="Usuń składnik"
        destructive
        onConfirm={remove}
      />
    </PageContainer>
  );
}
