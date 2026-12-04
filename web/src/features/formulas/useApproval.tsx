import { type ReactNode, useMemo, useState } from "react";
import { refusalOf } from "@/api/client";
import { approveVersion, decideDeviation, discardVersion, getFormula, requestDeviation, returnVersion, submitVersion, takeOverVersion, withdrawVersion } from "@/api/formulas";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { type ApprovalBlock, approvalBlocks, mayAuthor, mayDecideDeviation, mayReview, submissionRefusal } from "@/domain/approval";
import { type Total, totalOf } from "@/domain/composition";
import { discardsFormula, mayDiscard, mayTakeOver } from "@/domain/draft";
import { type Formula, type FormulaVersion, versionKey, versionName } from "@/domain/formula";
import { inciKey } from "@/domain/inci";
import { checkLimits, type IngredientCheck } from "@/domain/limit-check";
import type { User } from "@/domain/user";
import { closedByApproval } from "@/domain/variant";
import { blockText, percentOfThousandths, submissionRefusalText } from "@/lib/approval-terms";
import { MISSING } from "@/lib/limit-terms";
import { ApproveDialog, type ApproveRequest } from "./ApproveDialog";
import { CommentDialog, type CommentRequest } from "./CommentDialog";
import { VARIANT_STATE } from "./labels";
import type { CompositionLoad } from "./useComposition";

// The approval of the version the page shows (US-05; FR-12…FR-15, FR-29): what blocks it, who may
// act, and the actions with their dialogs. The section "Zatwierdzanie" and the limit table of
// "Skład" use the same actions. A refusal of an action started in the section shows there; one of
// an action in a dialog shows in the dialog, which stays open (UX-ACT-03). Taking over and
// discarding a draft variant join them (US-09; FR-23, FR-35; specs/034-copy-take-over-discard R7).

export interface DeviationActions {
  request?: (check: IngredientCheck) => void;
  accept?: (inci: string) => void;
  reject?: (inci: string) => void;
}

export interface Approval {
  version: FormulaVersion | undefined;
  /** The composition is loaded, so the checks and the total are known. */
  ready: boolean;
  /** The composition could not be loaded: nothing can be judged. */
  failed: boolean;
  checks: IngredientCheck[];
  total: Total | null;
  blocks: ApprovalBlock[];
  refusal: string | null;
  may: { author: boolean; review: boolean; decide: boolean; takeOver: boolean; discard: boolean };
  submit: () => void;
  takeOver: () => void;
  discard: () => void;
  withdraw: () => void;
  approve: () => void;
  giveBack: () => void;
  deviation: DeviationActions;
  /** The dialogs of the actions; render once on the page. */
  dialogs: ReactNode;
}

const warningText = (check: IngredientCheck) =>
  check.warning?.kind === "text" ? check.warning.texts.map((t) => t.text).join("; ") : MISSING;

const FAILED = "Nie udało się wykonać działania. Wersja pozostała bez zmian. Spróbuj ponownie.";

interface Options {
  formula: Formula;
  version: FormulaVersion | undefined;
  user: User | null;
  load: CompositionLoad;
  onFormulaChange: (formula: Formula) => void;
  /** Reloads the composition: an approval records the applied limits (BR-16). */
  reloadComposition: () => void;
  /** A variant was discarded: the formula as it is now, or null when the formula was discarded with it (FR-35). */
  onDiscarded: (formula: Formula | null) => void;
}

type Confirm =
  | { kind: "withdraw" }
  | { kind: "accept"; inci: string; total: number | undefined }
  | { kind: "take-over" }
  | { kind: "discard"; formula: boolean };

export function useApproval({ formula, version, user, load, onFormulaChange, reloadComposition, onDiscarded }: Options): Approval {
  const [refusal, setRefusal] = useState<string | null>(null);
  const [comment, setComment] = useState<CommentRequest | null>(null);
  const [approval, setApproval] = useState<ApproveRequest | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  /** The refusal of the open confirm dialog, told inside it (UX-FEED-02). */
  const [confirmRefusal, setConfirmRefusal] = useState<string | null>(null);

  const composition = load.status === "ready" ? load.composition : null;
  const productType = version?.productType ?? "leave-on";
  const checks = useMemo(() => (composition ? checkLimits(composition.phases, composition.ingredients, productType) : []), [composition, productType]);
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const blocks = useMemo(() => (version ? approvalBlocks(checks, version.deviations) : []), [checks, version]);
  const may = {
    author: mayAuthor(user, version),
    review: mayReview(user, version),
    decide: mayDecideDeviation(user, version),
    takeOver: mayTakeOver(user, version),
    discard: mayDiscard(user, version),
  };

  const number = formula.number;
  // The version's key in requests ("3A") and its name in texts ("v3 A"; US-06 research R1, R3).
  const n = version ? versionKey(version) : "1A";
  const name = version ? versionName(version) : "";
  const state = version?.state ?? "draft";

  /** Runs an action; resolves null when it was done, otherwise the message to show. */
  async function run(action: () => Promise<Formula>, success: string, after?: () => void): Promise<string | null> {
    try {
      onFormulaChange(await action());
      toast.add({ title: success, type: "success" });
      after?.();
      return null;
    } catch (error) {
      return refusalOf(error)?.message ?? FAILED;
    }
  }

  /** An action of the section: its refusal shows in the section. */
  async function inSection(action: () => Promise<Formula>, success: string) {
    setRefusal(null);
    setRefusal(await run(action, success));
  }

  /** An action of a confirm dialog: a failure keeps the dialog open (it throws) and tells its reason in it. */
  async function confirmed(action: () => Promise<Formula>, success: string) {
    setConfirmRefusal(null);
    const message = await run(action, success);
    if (message) {
      setConfirmRefusal(message);
      throw new Error(message);
    }
  }

  const openConfirm = (next: Confirm) => {
    setRefusal(null);
    setConfirmRefusal(null);
    setConfirm(next);
  };

  const submit = () => {
    const refused = total ? submissionRefusal(total) : null;
    if (refused) setRefusal(submissionRefusalText(refused.total));
    else void inSection(() => submitVersion(number, n, state), `Przesłano ${name} do zatwierdzenia`);
  };

  const approve = () => {
    setRefusal(null);
    const block = blocks[0];
    if (block) {
      setRefusal(blockText(block));
      return;
    }
    setApproval({
      version: name,
      closes: version ? closedByApproval(formula, version).map((v) => `${versionName(v)} (${VARIANT_STATE[v.state]})`) : [],
      warnings: checks.filter((c) => c.warning).map((c) => ({ inci: c.inci, text: warningText(c) })),
      onApprove: (acknowledged) => run(() => approveVersion(number, n, state, acknowledged), `Zatwierdzono ${name}`, reloadComposition),
    });
  };

  const giveBack = () => {
    setRefusal(null);
    setComment({
      title: `Zwrócić ${name} do poprawy?`,
      description: "Wersja wróci do autora jako szkic. Autor zobaczy komentarz nad składem, aż prześle wersję ponownie.",
      label: "Komentarz dla autora",
      hint: "Co trzeba poprawić. Najwyżej 500 znaków.",
      submitLabel: "Zwróć do poprawy",
      onSave: (text) => run(() => returnVersion(number, n, state, text), `Zwrócono ${name} do poprawy`),
    });
  };

  const deviation: DeviationActions = {
    // Only an open variant takes a request; a variant not selected is read-only (BR-25).
    request: may.author && (state === "draft" || state === "submitted")
      ? (check) => {
          setRefusal(null);
          setComment({
            title: `Odstępstwo: ${check.inci}`,
            description: `Suma ${percentOfThousandths(check.total)} przekracza limit wewnętrzny. Decyzję podejmie kierownik R&D; odstępstwo obejmie sumę z chwili przyjęcia i tylko tę wersję.`,
            label: "Uzasadnienie",
            hint: "Dlaczego ten poziom jest potrzebny. Najwyżej 500 znaków.",
            submitLabel: "Poproś o odstępstwo",
            onSave: (text) => run(() => requestDeviation(number, n, state, check.inci, text), `Poproszono o odstępstwo: ${check.inci}`),
          });
        }
      : undefined,
    accept: may.decide
      ? (inci) => openConfirm({ kind: "accept", inci, total: checks.find((c) => inciKey(c.inci) === inciKey(inci))?.total })
      : undefined,
    reject: may.decide
      ? (inci) => {
          setRefusal(null);
          setComment({
            title: `Odrzucić odstępstwo: ${inci}?`,
            description: "Autor zobaczy komentarz i może poprosić ponownie z nowym uzasadnieniem.",
            label: "Komentarz",
            hint: "Dlaczego odstępstwo jest odrzucone. Najwyżej 500 znaków.",
            submitLabel: "Odrzuć odstępstwo",
            onSave: (text) => run(() => decideDeviation(number, n, state, inci, false, text), `Odrzucono odstępstwo: ${inci}`),
          });
        }
      : undefined,
  };

  /**
   * A refused take-over or discard: someone changed the variant meanwhile, so the page reloads the
   * formula under the dialog, which tells the reason (spec Edge Cases).
   */
  async function refusedOnStalePage(error: unknown): Promise<never> {
    const message = refusalOf(error)?.message ?? FAILED;
    setConfirmRefusal(message);
    // Best effort: when the reload fails too, the dialog still tells the refusal and the page keeps what it shows.
    const current = await getFormula(number).then(
      (formula) => formula,
      () => undefined,
    );
    if (current) onFormulaChange(current);
    if (current === null) {
      // The formula was discarded meanwhile: the page leaves for the list and says why.
      toast.add({ title: `Receptura ${number} została odrzucona`, description: message, type: "warning" });
      onDiscarded(null);
    }
    throw new Error(message, { cause: error });
  }

  /** Takes over the variant whose author the page shows (FR-23). */
  async function takeOverConfirmed(shown: FormulaVersion) {
    setConfirmRefusal(null);
    try {
      onFormulaChange(await takeOverVersion(number, n, state, shown.author.id));
      toast.add({ title: `Przejęto wariant ${name}`, type: "success" });
    } catch (error) {
      await refusedOnStalePage(error);
    }
  }

  /** The discard of the confirm dialog: the formula goes back to the page, or the page leaves for the list (FR-35, CR-004). */
  async function discardConfirmed(shown: FormulaVersion) {
    setConfirmRefusal(null);
    try {
      const changed = await discardVersion(number, n, state, shown.author.id);
      toast.add({ title: changed ? `Odrzucono wariant ${name}` : `Odrzucono recepturę ${number}`, type: "success" });
      onDiscarded(changed);
    } catch (error) {
      await refusedOnStalePage(error);
    }
  }

  const confirmText = (open: Confirm | null): { title: string; description: string; label: string; destructive?: boolean } => {
    switch (open?.kind) {
      case "accept":
        return {
          title: `Przyjąć odstępstwo: ${open.inci}?`,
          description: `Odstępstwo obejmie obecną sumę składnika${open.total === undefined ? "" : ` (${percentOfThousandths(open.total)})`} i tylko tę wersję; wygaśnie, gdy suma wzrośnie.`,
          label: "Przyjmij odstępstwo",
        };
      case "take-over":
        return {
          title: `Przejąć wariant ${name}?`,
          description: `Wariant przejdzie na Ciebie: możesz zmieniać jego skład, przesłać go lub odrzucić. Dotychczasowy autor (${version?.author.name ?? ""}) zostaje wśród osób, które go edytowały, więc nie zatwierdzi go.`,
          label: "Przejmij wariant",
        };
      case "discard":
        return {
          title: `Odrzucić ${name}?`,
          description: open.formula
            ? `Tej operacji nie można cofnąć. Skład wariantu i prośby o odstępstwo zostaną usunięte. Receptura ${number} zniknie z listy, bo nie ma innej wersji. Numeru ${number} nie będzie można użyć ponownie.`
            : "Tej operacji nie można cofnąć. Skład wariantu i prośby o odstępstwo zostaną usunięte; w tabeli „Wersje” zostanie ślad, kto i kiedy go odrzucił. Pozostałe warianty i wersja obowiązująca się nie zmienią.",
          label: "Odrzuć wariant",
          destructive: true,
        };
      default:
        return {
          title: `Wycofać ${name} do szkicu?`,
          description: "Wersja wróci do szkicu i znów będzie można zmieniać skład. Aby ją zatwierdzić, trzeba ją przesłać ponownie.",
          label: "Wycofaj do szkicu",
        };
    }
  };
  const shown = confirmText(confirm);

  const dialogs = (
    <>
      <CommentDialog request={comment} onClose={() => setComment(null)} />
      <ApproveDialog request={approval} onClose={() => setApproval(null)} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => (open ? undefined : setConfirm(null))}
        title={shown.title}
        description={confirmRefusal ? `Nie można: ${confirmRefusal}` : shown.description}
        confirmLabel={shown.label}
        destructive={shown.destructive}
        onConfirm={() => {
          switch (confirm?.kind) {
            case "accept":
              return confirmed(() => decideDeviation(number, n, state, confirm.inci, true), `Przyjęto odstępstwo: ${confirm.inci}`);
            // Both are offered only for a version the page shows (may.takeOver, may.discard).
            case "take-over":
              return version ? takeOverConfirmed(version) : undefined;
            case "discard":
              return version ? discardConfirmed(version) : undefined;
            default:
              return confirmed(() => withdrawVersion(number, n, state), `Wycofano ${name} do szkicu`);
          }
        }}
      />
    </>
  );

  return {
    version,
    ready: composition !== null,
    failed: load.status === "failed",
    checks,
    total,
    blocks,
    refusal,
    may,
    submit,
    withdraw: () => openConfirm({ kind: "withdraw" }),
    takeOver: () => openConfirm({ kind: "take-over" }),
    discard: () => openConfirm({ kind: "discard", formula: version ? discardsFormula(formula, version) : false }),
    approve,
    giveBack,
    deviation,
    dialogs,
  };
}
