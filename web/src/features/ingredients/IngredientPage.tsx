import { CheckIcon, CircleAlertIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { confirmLimit, deleteIngredient, getIngredient } from "@/api/ingredients";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { StatusBadge } from "@/components/blocks/data-table";
import { useFormat } from "@/components/blocks/i18n";
import { Link, useNavigateTo, useRouteParams } from "@/components/blocks/navigation";
import { PageContainer, PageHeader, PageSection, PageSections } from "@/components/blocks/page";
import { ErrorState, LoadingState, NotFound } from "@/components/blocks/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { PRODUCT_TYPES, type ProductType } from "@/domain/formula";
import { effectiveLimit, formOf, type Ingredient, LIMIT_KINDS, type LimitKind, sameSlot } from "@/domain/ingredient";
import { hasRole } from "@/domain/user";
import { changedBy } from "@/lib/changed";
import { DefinitionRow } from "@/lib/definition";
import { useSession } from "@/lib/session-context";
import { KIND, PRODUCT_TYPE } from "@/lib/limit-terms";
import { refusalText } from "@/lib/refusals";
import { EffectiveLimitText, LimitFormText } from "@/lib/limit-text";

// The details of an ingredient (US-02 US3, US4; FR-28, BR-21, BR-23): its four limits (legal and
// internal for leave-on and rinse-off) with source, verification date and last change, the limit
// that applies to each product type and the raw materials that consist of it. Regulatory edits
// and confirms limits, renames and deletes the ingredient while no raw material uses it.

type Load = { status: "loading" } | { status: "failed" } | { status: "ready"; ingredient: Ingredient | null };

const SLOTS: Array<{ productType: ProductType; kind: LimitKind }> = PRODUCT_TYPES.flatMap((productType) => LIMIT_KINDS.map((kind) => ({ productType, kind })));

function LimitActions({ name, edit, onConfirm }: { name: string; edit: { ingredientId: string; kind: LimitKind; productType: ProductType }; onConfirm?: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Akcje: limit ${name}`} />}>
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuGroup>
          {/* Editing goes to another page, so the item is a link (UX-ACT-04). */}
          <DropdownMenuItem render={<Link to="/ingredients/$ingredientId/limits/$kind/$productType" params={edit} />}>
            <PencilIcon />
            Edytuj limit
          </DropdownMenuItem>
          {onConfirm ? (
            <DropdownMenuItem onClick={onConfirm}>
              <CheckIcon />
              Potwierdź aktualność
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The four limits; regulatory's actions sit in one menu per row, so the table fits its section. */
function Limits({ ingredient, canEdit, onConfirm }: { ingredient: Ingredient; canEdit: boolean; onConfirm: (kind: LimitKind, productType: ProductType) => void }) {
  const format = useFormat();
  return (
    <Table aria-label={`Limity składnika ${ingredient.inciName}`}>
      <TableHeader>
        <TableRow>
          <TableHead>Typ produktu / rodzaj</TableHead>
          <TableHead>Limit</TableHead>
          <TableHead>Źródło i weryfikacja</TableHead>
          <TableHead>Ostatnia zmiana</TableHead>
          {canEdit ? (
            <TableHead>
              <span className="sr-only">Akcje</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {SLOTS.map(({ productType, kind }) => {
          const limit = ingredient.limits.find((l) => sameSlot(l, { limitKindCode: kind, productTypeCode: productType }));
          const name = `${KIND[kind].label.toLowerCase()} ${PRODUCT_TYPE[productType]}`;
          return (
            <TableRow key={`${kind}-${productType}`}>
              <TableCell>
                <span className="grid">
                  <span>{PRODUCT_TYPE[productType]}</span>
                  <span className="text-muted-foreground">{KIND[kind].label}</span>
                </span>
              </TableCell>
              <TableCell>
                <LimitFormText form={limit ? formOf(limit) : null} />
              </TableCell>
              <TableCell>
                {limit ? (
                  <span className="grid gap-1">
                    <span>{limit.sourceDesc}</span>
                    {limit.verificationDate ? (
                      <span className="text-muted-foreground tabular-nums">{format.date(limit.verificationDate, "medium")}</span>
                    ) : (
                      <StatusBadge label="niezweryfikowany" tone="warning" />
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">–</span>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {limit ? (
                  <span className="grid">
                    <span>{changedBy(limit.changedBy)}</span>
                    <span className="tabular-nums">{format.dateTime(limit.lastChangeTs)}</span>
                  </span>
                ) : (
                  "–"
                )}
              </TableCell>
              {canEdit ? (
                <TableCell className="text-end">
                  <LimitActions
                    name={name}
                    edit={{ ingredientId: ingredient.id, kind, productType }}
                    onConfirm={limit ? () => onConfirm(kind, productType) : undefined}
                  />
                </TableCell>
              ) : null}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

function RawMaterials({ ingredient }: { ingredient: Ingredient }) {
  if (ingredient.rawMaterials.length === 0) return <p className="text-muted-foreground">Żaden surowiec nie ma tego składnika.</p>;
  return (
    <ul className="grid gap-2">
      {ingredient.rawMaterials.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-2">
          <Link to="/raw-materials/$rawMaterialId" params={{ rawMaterialId: r.id }} className="font-mono font-medium underline-offset-4 hover:underline">
            {r.rawMaterialCode}
          </Link>
          <span>{r.tradeName}</span>
          {r.rawMaterialStatusCode === "active" ? null : <StatusBadge label="Nieaktywny" tone="neutral" />}
        </li>
      ))}
    </ul>
  );
}

export function IngredientPage() {
  const { ingredientId: id = "" } = useRouteParams();
  const { user } = useSession();
  const canEdit = hasRole(user, "Ingredient.Editor");
  const navigateTo = useNavigateTo();
  const format = useFormat();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [refused, setRefused] = useState<"rename" | "delete" | null>(null);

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
      setRefused(null);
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
      const refused = refusalText(error, { "ingredient-in-use": "Składnik jest w składzie surowców, więc nie można go usunąć." });
      if (refused) toast.add({ title: refused, type: "error" });
      throw error;
    }
    toast.add({ title: `Usunięto składnik ${ingredient?.inciName ?? ""}`, type: "success" });
    navigateTo("/ingredients");
  }

  const actions =
    canEdit && ingredient ? (
      <div className="flex flex-wrap gap-2">
        {used > 0 ? (
          <Button variant="outline" onClick={() => setRefused("rename")}>
            <PencilIcon data-icon="inline-start" aria-hidden />
            Zmień nazwę
          </Button>
        ) : (
          <Link to="/ingredients/$ingredientId/edit" params={{ ingredientId: id }} className={buttonVariants({ variant: "outline" })}>
            <PencilIcon data-icon="inline-start" aria-hidden />
            Zmień nazwę
          </Link>
        )}
        <Button variant="destructive" onClick={() => (used > 0 ? setRefused("delete") : setDeleting(true))}>
          <Trash2Icon data-icon="inline-start" aria-hidden />
          Usuń
        </Button>
      </div>
    ) : null;

  return (
    <PageContainer>
      <PageHeader title={ingredient ? ingredient.inciName : "Składnik INCI"} description="Składnik Słownika INCI z limitami prawnymi i wewnętrznymi." actions={actions} />
      {refused && used > 0 ? (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertTitle>{refused === "rename" ? "Nie można zmienić nazwy składnika" : "Nie można usunąć składnika"}</AlertTitle>
          <AlertDescription>
            Składnik jest w składzie {used === 1 ? "1 surowca" : `${used} surowców`}. Nazwę zmienia się i usuwa tylko w składniku, którego nie ma w żadnym surowcu.
          </AlertDescription>
        </Alert>
      ) : null}
      {load.status === "failed" ? (
        <ErrorState description="Nie udało się wczytać składnika." onRetry={retry} />
      ) : (
        <PageSections>
          <PageSection id="effective" title="Obowiązujący limit" description="Niższy z limitu prawnego i wewnętrznego dla każdego typu produktu.">
            {ingredient ? (
              <dl className="grid gap-3">
                {PRODUCT_TYPES.map((type) => (
                  <DefinitionRow key={type} term={PRODUCT_TYPE[type]}>
                    <EffectiveLimitText limit={effectiveLimit(ingredient.limits, type)} />
                  </DefinitionRow>
                ))}
                <DefinitionRow term="Ostatnia zmiana">
                  {changedBy(ingredient.changedBy)} · <span className="tabular-nums">{format.dateTime(ingredient.lastChangeTs)}</span>
                </DefinitionRow>
              </dl>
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
      )}
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Usunąć składnik ${ingredient?.inciName ?? ""}?`}
        description="Składnik zniknie ze Słownika INCI razem z jego limitami. Tego nie można cofnąć."
        confirmLabel="Usuń składnik"
        destructive
        onConfirm={remove}
      />
    </PageContainer>
  );
}
