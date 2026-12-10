import { type ReactNode, useMemo, useState } from "react";
import { isNotFound } from "@/api/client";
import { approveVersion, decideDeviation, discardVersion, getFormula, requestDeviation, returnVersion, submitVersion, takeOverVersion, withdrawVersion } from "@/api/formulas";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { type ApprovalBlock, approvalBlocks, deviationOf, mayAuthor, mayDecideDeviation, mayReview, submissionRefusal } from "@/domain/approval";
import type { Total } from "@/domain/composition";
import { discardsFormula, mayDiscard, mayTakeOver } from "@/domain/draft";
import { type Formula, type FormulaVersion, isOpen, versionName, withVersion } from "@/domain/formula";
import { inciKey } from "@/domain/ingredient";
import type { IngredientCheck } from "@/domain/limit-check";
import type { CurrentUser } from "@/domain/user";
import { closedByApproval } from "@/domain/variant";
import { blockText, percentOfShare, submissionRefusalText } from "@/lib/approval-terms";
import { MISSING } from "@/lib/limit-terms";
import { refusalText, STALE } from "@/lib/refusals";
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
  accept?: (inciName: string) => void;
  reject?: (inciName: string) => void;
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
  check.limitWarningCode === "text" ? (check.limit.conditions ?? []).map((t) => t.conditionDesc).join("; ") : MISSING;

/** The words of a refused decision on a deviation. */
const DECISION_WORDS = { "version-not-open": STALE };

const FAILED = "Nie udało się wykonać działania. Wersja pozostała bez zmian. Spróbuj ponownie.";

/** A take-over or discard of a variant that is no longer the draft the page shows (spec Edge Cases). */
const NOT_DRAFT = "Wariant nie jest już szkicem.";

/** A variant someone else took over since the page showed it (spec Edge Cases). */
const OTHER_AUTHOR = "Wariant ma już innego autora.";

interface Options {
  formula: Formula;
  version: FormulaVersion | undefined;
  user: CurrentUser | null;
  load: CompositionLoad;
  onFormulaChange: (formula: Formula) => void;
  /** Reloads the composition: an approval records the applied limits (BR-16). */
  reloadComposition: () => void;
  /** A variant was discarded: the formula as it is now, or null when the formula was discarded with it (FR-35). */
  onDiscarded: (formula: Formula | null) => void;
}

type Confirm =
  | { kind: "withdraw" }
  | { kind: "accept"; inciName: string; total: string | undefined }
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
  const checks = useMemo(() => composition?.checks ?? [], [composition]);
  const total = composition?.total ?? null;
  const blocks = useMemo(() => (version ? approvalBlocks(checks, version.deviations) : []), [checks, version]);
  const may = {
    author: mayAuthor(user, version),
    review: mayReview(user, version),
    decide: mayDecideDeviation(user, version),
    takeOver: mayTakeOver(user, version),
    discard: mayDiscard(user, version),
  };

  const number = formula.formulaNum;
  // The version's id in requests and its name in texts ("v3 A"; US-06 research R3).
  const n = version?.id ?? "";
  const name = version ? versionName(version) : "";

  /**
   * The formula after a step, which answers only its version: read again, as an approval also
   * supersedes the version in force and closes the other variants (BR-25); when that read fails,
   * the version as answered.
   */
  async function afterStep(changed: FormulaVersion) {
    const current = await getFormula(formula.id).catch(() => undefined);
    onFormulaChange(current ?? withVersion(formula, changed));
  }

  /** Runs an action; resolves null when it was done, otherwise the message to show, in the step's own words for its refusal. */
  async function run(action: () => Promise<FormulaVersion>, success: string, words: Record<string, string> = {}, after?: () => void): Promise<string | null> {
    try {
      await afterStep(await action());
      toast.add({ title: success, type: "success" });
      after?.();
      return null;
    } catch (error) {
      return refusalText(error, words) ?? FAILED;
    }
  }

  /** An action of the section: its refusal shows in the section. */
  async function inSection(action: () => Promise<FormulaVersion>, success: string, words: Record<string, string>) {
    setRefusal(null);
    setRefusal(await run(action, success, words));
  }

  /** An action of a confirm dialog: a failure keeps the dialog open (it throws) and tells its reason in it. */
  async function confirmed(action: () => Promise<FormulaVersion>, success: string, words: Record<string, string>) {
    setConfirmRefusal(null);
    const message = await run(action, success, words);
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
    if (refused) {
      setRefusal(submissionRefusalText(refused.totalSharePct));
      return;
    }
    const totalText = submissionRefusalText(total?.totalSharePct ?? "0");
    void inSection(() => submitVersion(n), `Przesłano ${name} do zatwierdzenia`, {
      // the page showed a draft, so another state means it changed meanwhile
      "version-not-draft": STALE,
      "total-missing": totalText,
      "total-excess": totalText,
      "total-overflow": totalText,
    });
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
      closes: version ? closedByApproval(formula, version).map((v) => `${versionName(v)} (${VARIANT_STATE[v.versionStatusCode]})`) : [],
      warnings: checks.filter((c) => c.limitWarningCode).map((c) => ({ inci: c.inciName, text: warningText(c) })),
      onApprove: (acknowledged) => {
        const ids = checks.filter((c) => acknowledged.some((inci) => inciKey(inci) === inciKey(c.inciName))).map((c) => c.ingredientId);
        return run(
          () => approveVersion(n, ids),
          `Zatwierdzono ${name}`,
          { "version-not-submitted": STALE, "limit-exceeded": STALE, "warning-not-acknowledged": "Potwierdź ostrzeżenie każdego składnika." },
          reloadComposition,
        );
      },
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
      onSave: (text) => run(() => returnVersion(n, text), `Zwrócono ${name} do poprawy`, { "version-not-submitted": STALE }),
    });
  };

  const deviation: DeviationActions = {
    // Only an open variant takes a request; a variant not selected is read-only (BR-25).
    request: may.author && version && isOpen(version)
      ? (check) => {
          setRefusal(null);
          setComment({
            title: `Odstępstwo: ${check.inciName}`,
            description: `Suma ${percentOfShare(check.ingredientTotalSharePct)} przekracza limit wewnętrzny. Decyzję podejmie kierownik R&D; odstępstwo obejmie sumę z chwili przyjęcia i tylko tę wersję.`,
            label: "Uzasadnienie",
            hint: "Dlaczego ten poziom jest potrzebny. Najwyżej 500 znaków.",
            submitLabel: "Poproś o odstępstwo",
            onSave: (text) =>
              run(() => requestDeviation(n, check.ingredientId, text), `Poproszono o odstępstwo: ${check.inciName}`, {
                "deviation-legal-limit": `Od limitu prawnego nie ma odstępstwa (${check.inciName}).`,
                "deviation-not-needed": `${check.inciName} nie wymaga odstępstwa od limitu wewnętrznego.`,
                "deviation-pending": `Prośba o odstępstwo dla ${check.inciName} już czeka na decyzję.`,
              }),
          });
        }
      : undefined,
    accept: may.decide
      ? (inciName) => openConfirm({ kind: "accept", inciName, total: checks.find((c) => inciKey(c.inciName) === inciKey(inciName))?.ingredientTotalSharePct })
      : undefined,
    reject: may.decide
      ? (inciName) => {
          setRefusal(null);
          setComment({
            title: `Odrzucić odstępstwo: ${inciName}?`,
            description: "Autor zobaczy komentarz i może poprosić ponownie z nowym uzasadnieniem.",
            label: "Komentarz",
            hint: "Dlaczego odstępstwo jest odrzucone. Najwyżej 500 znaków.",
            submitLabel: "Odrzuć odstępstwo",
            onSave: (text) => run(() => decide(inciName, false, text), `Odrzucono odstępstwo: ${inciName}`, DECISION_WORDS),
          });
        }
      : undefined,
  };

  /**
   * A refused take-over or discard: someone changed the variant meanwhile, so the page reloads the
   * formula under the dialog, which tells the reason (spec Edge Cases).
   */
  async function refusedOnStalePage(error: unknown, words: Record<string, string>, forbidden?: string): Promise<never> {
    const message = isNotFound(error) ? NOT_DRAFT : (refusalText(error, words, forbidden) ?? FAILED);
    setConfirmRefusal(message);
    // Best effort: when the reload fails too, the dialog still tells the refusal and the page keeps what it shows.
    const current = await getFormula(formula.id).then(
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

  /**
   * Takes over the variant the page shows (FR-23). The API takes a draft over from whoever is its
   * author now, so the page first checks that the author it shows still is (spec Edge Cases).
   */
  async function takeOverConfirmed(shown: FormulaVersion) {
    setConfirmRefusal(null);
    let changed: FormulaVersion;
    try {
      const current = await getFormula(formula.id);
      const now = current?.versions.find((v) => v.id === shown.id);
      if (now && now.versionStatusCode === "draft" && now.author.id !== shown.author.id) {
        setConfirmRefusal(OTHER_AUTHOR);
        onFormulaChange(current!);
        throw new Error(OTHER_AUTHOR);
      }
      changed = await takeOverVersion(shown.id);
    } catch (error) {
      if (error instanceof Error && error.message === OTHER_AUTHOR) throw error;
      return refusedOnStalePage(error, { "version-not-draft": NOT_DRAFT });
    }
    await afterStep(changed);
    toast.add({ title: `Przejęto wariant ${name}`, type: "success" });
  }

  /** The discard of the confirm dialog: the formula goes back to the page, or the page leaves for the list (FR-35, CR-004). */
  async function discardConfirmed(shown: FormulaVersion) {
    setConfirmRefusal(null);
    let changed: Formula;
    try {
      changed = await discardVersion(shown.id);
    } catch (error) {
      // A 403: someone took the variant over meanwhile, so it is no longer the caller's.
      return refusedOnStalePage(error, { "version-not-draft": NOT_DRAFT }, OTHER_AUTHOR);
    }
    const gone = changed.formulaStatusCode === "discarded";
    toast.add({ title: gone ? `Odrzucono recepturę ${number}` : `Odrzucono wariant ${name}`, type: "success" });
    onDiscarded(gone ? null : changed);
  }

  /** Decides the waiting deviation request of an ingredient (FR-15). */
  function decide(inciName: string, accepted: boolean, comment?: string): Promise<FormulaVersion> {
    const request = version ? deviationOf(version.deviations, inciName) : undefined;
    if (!request) return Promise.reject(new Error(`No deviation request for ${inciName}`));
    return decideDeviation(request.id, accepted, comment);
  }

  const confirmText = (open: Confirm | null): { title: string; description: string; label: string; destructive?: boolean } => {
    switch (open?.kind) {
      case "accept":
        return {
          title: `Przyjąć odstępstwo: ${open.inciName}?`,
          description: `Odstępstwo obejmie obecną sumę składnika${open.total === undefined ? "" : ` (${percentOfShare(open.total)})`} i tylko tę wersję; wygaśnie, gdy suma wzrośnie.`,
          label: "Przyjmij odstępstwo",
        };
      case "take-over":
        return {
          title: `Przejąć wariant ${name}?`,
          description: `Wariant przejdzie na Ciebie: możesz zmieniać jego skład, przesłać go lub odrzucić. Dotychczasowy autor (${version?.author.userName ?? ""}) zostaje wśród osób, które go edytowały, więc nie zatwierdzi go.`,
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
              return confirmed(() => decide(confirm.inciName, true), `Przyjęto odstępstwo: ${confirm.inciName}`, DECISION_WORDS);
            // Both are offered only for a version the page shows (may.takeOver, may.discard).
            case "take-over":
              return version ? takeOverConfirmed(version) : undefined;
            case "discard":
              return version ? discardConfirmed(version) : undefined;
            default:
              return confirmed(() => withdrawVersion(n), `Wycofano ${name} do szkicu`, { "version-not-submitted": STALE });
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
