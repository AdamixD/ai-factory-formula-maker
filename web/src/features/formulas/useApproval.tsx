import { type ReactNode, useMemo, useState } from "react";
import { refusalOf } from "@/api/client";
import { approveVersion, decideDeviation, requestDeviation, returnVersion, submitVersion, withdrawVersion } from "@/api/formulas";
import { ConfirmDialog } from "@/components/blocks/confirm-dialog";
import { useFormat } from "@/components/blocks/i18n";
import { toast } from "@/components/ui/toast";
import { type ApprovalBlock, approvalBlocks, mayAuthor, mayDecideDeviation, mayReview, submissionRefusal } from "@/domain/approval";
import { fromThousandths, type Total, totalOf } from "@/domain/composition";
import type { Formula, FormulaVersion } from "@/domain/formula";
import { checkLimits, type IngredientCheck } from "@/domain/limit-check";
import type { User } from "@/domain/user";
import { MISSING, percentText } from "@/lib/limit-terms";
import { ApproveDialog, type ApproveRequest } from "./ApproveDialog";
import { CommentDialog, type CommentRequest } from "./CommentDialog";
import type { CompositionLoad } from "./useComposition";

// The approval of the version the page shows (US-05; FR-12…FR-15, FR-29): what blocks it, who may
// act, and the actions with their dialogs. The section "Zatwierdzanie" and the limit table of
// "Skład" use the same actions; a refusal of the mock shows in the section until the next action.

type Format = ReturnType<typeof useFormat>;

export interface DeviationActions {
  request?: (check: IngredientCheck) => void;
  accept?: (inci: string) => void;
  reject?: (inci: string) => void;
}

export interface Approval {
  version: FormulaVersion | undefined;
  /** The composition is loaded, so the checks and the total are known. */
  ready: boolean;
  checks: IngredientCheck[];
  total: Total | null;
  blocks: ApprovalBlock[];
  refusal: string | null;
  may: { author: boolean; review: boolean; decide: boolean };
  submit: () => void;
  withdraw: () => void;
  approve: () => void;
  giveBack: () => void;
  deviation: DeviationActions;
  /** The dialogs of the actions; render once on the page. */
  dialogs: ReactNode;
}

/** The refusal of approval in words, the same as the mock's. */
export function blockText(format: Format, block: ApprovalBlock): string {
  const limit = percentText(format, fromThousandths(block.limit));
  return block.kind === "legal"
    ? `${block.inci} przekracza limit prawny ${limit}; tej wersji nie można zatwierdzić.`
    : `${block.inci} przekracza limit wewnętrzny ${limit} – wymaga przyjętego odstępstwa.`;
}

export const submissionText = (format: Format, total: number) =>
  `Suma składu to ${percentText(format, fromThousandths(total))}; przesłać można tylko 100,00 % ±0,01 %.`;

const warningText = (check: IngredientCheck) =>
  check.warning?.kind === "text" ? check.warning.texts.map((t) => t.text).join("; ") : MISSING;

interface Options {
  formula: Formula;
  version: FormulaVersion | undefined;
  user: User | null;
  load: CompositionLoad;
  onFormulaChange: (formula: Formula) => void;
  /** Reloads the composition: an approval records the applied limits (BR-16). */
  reloadComposition: () => void;
}

type Confirm = { kind: "withdraw" } | { kind: "accept"; inci: string };

export function useApproval({ formula, version, user, load, onFormulaChange, reloadComposition }: Options): Approval {
  const format = useFormat();
  const [refusal, setRefusal] = useState<string | null>(null);
  const [comment, setComment] = useState<CommentRequest | null>(null);
  const [approval, setApproval] = useState<ApproveRequest | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const composition = load.status === "ready" ? load.composition : null;
  const productType = version?.productType ?? "leave-on";
  const checks = useMemo(() => (composition ? checkLimits(composition.phases, composition.ingredients, productType) : []), [composition, productType]);
  const total = useMemo(() => (composition ? totalOf(composition) : null), [composition]);
  const blocks = useMemo(() => (version ? approvalBlocks(checks, version.deviations) : []), [checks, version]);
  const may = { author: mayAuthor(user, version), review: mayReview(user, version), decide: mayDecideDeviation(user, version) };

  const number = formula.number;
  const n = version?.version ?? 1;
  const state = version?.state ?? "draft";

  /** Runs an action; a refusal with a message shows in the section, any other failure becomes a toast. */
  async function run(action: () => Promise<Formula>, success: string, after?: () => void): Promise<boolean> {
    setRefusal(null);
    try {
      onFormulaChange(await action());
      toast.add({ title: success, type: "success" });
      after?.();
      return true;
    } catch (error) {
      const message = refusalOf(error)?.message;
      if (message) setRefusal(message);
      else toast.add({ title: "Nie udało się wykonać działania", description: "Wersja pozostała bez zmian. Spróbuj ponownie.", type: "error" });
      return false;
    }
  }

  const submit = () => {
    const refused = total ? submissionRefusal(total) : null;
    if (refused) setRefusal(submissionText(format, refused.total));
    else void run(() => submitVersion(number, n, state), `Przesłano v${n} do zatwierdzenia`);
  };

  const approve = () => {
    setRefusal(null);
    const block = blocks[0];
    if (block) {
      setRefusal(blockText(format, block));
      return;
    }
    setApproval({
      version: n,
      warnings: checks.filter((c) => c.warning).map((c) => ({ inci: c.inci, text: warningText(c) })),
      onApprove: (acknowledged) => run(() => approveVersion(number, n, state, acknowledged), `Zatwierdzono v${n}`, reloadComposition),
    });
  };

  const giveBack = () => {
    setRefusal(null);
    setComment({
      title: `Zwrócić v${n} do poprawy?`,
      description: "Wersja wróci do autora jako szkic. Autor zobaczy komentarz nad składem, aż prześle wersję ponownie.",
      label: "Komentarz dla autora",
      hint: "Co trzeba poprawić. Najwyżej 500 znaków.",
      submitLabel: "Zwróć do poprawy",
      onSave: (text) => run(() => returnVersion(number, n, state, text), `Zwrócono v${n} do poprawy`),
    });
  };

  const deviation: DeviationActions = {
    request: may.author
      ? (check) => {
          setRefusal(null);
          setComment({
            title: `Odstępstwo: ${check.inci}`,
            description: `Suma ${percentText(format, fromThousandths(check.total))} przekracza limit wewnętrzny. Decyzję podejmie kierownik R&D; odstępstwo obejmie tę sumę i tylko tę wersję.`,
            label: "Uzasadnienie",
            hint: "Dlaczego ten poziom jest potrzebny. Najwyżej 500 znaków.",
            submitLabel: "Poproś o odstępstwo",
            onSave: (text) => run(() => requestDeviation(number, n, state, check.inci, text), `Poproszono o odstępstwo: ${check.inci}`),
          });
        }
      : undefined,
    accept: may.decide ? (inci) => setConfirm({ kind: "accept", inci }) : undefined,
    reject: may.decide
      ? (inci) => {
          setRefusal(null);
          setComment({
            title: `Odrzucić odstępstwo: ${inci}?`,
            description: "Autor zobaczy komentarz i może poprosić ponownie z nowym uzasadnieniem.",
            label: "Komentarz",
            hint: "Dlaczego odstępstwo jest odrzucone. Najwyżej 500 znaków.",
            submitLabel: "Odrzuć odstępstwo",
            destructive: true,
            onSave: (text) => run(() => decideDeviation(number, n, state, inci, false, text), `Odrzucono odstępstwo: ${inci}`),
          });
        }
      : undefined,
  };

  const dialogs = (
    <>
      <CommentDialog request={comment} onClose={() => setComment(null)} />
      <ApproveDialog request={approval} onClose={() => setApproval(null)} />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => (open ? undefined : setConfirm(null))}
        title={confirm?.kind === "accept" ? `Przyjąć odstępstwo: ${confirm.inci}?` : `Wycofać v${n} do szkicu?`}
        description={
          confirm?.kind === "accept"
            ? "Odstępstwo obejmie obecną sumę składnika i tylko tę wersję; wygaśnie, gdy suma wzrośnie."
            : "Wersja wróci do szkicu i znów będzie można zmieniać skład. Aby ją zatwierdzić, trzeba ją przesłać ponownie."
        }
        confirmLabel={confirm?.kind === "accept" ? "Przyjmij odstępstwo" : "Wycofaj do szkicu"}
        onConfirm={async () => {
          if (confirm?.kind === "accept") await run(() => decideDeviation(number, n, state, confirm.inci, true), `Przyjęto odstępstwo: ${confirm.inci}`);
          else await run(() => withdrawVersion(number, n, state), `Wycofano v${n} do szkicu`);
        }}
      />
    </>
  );

  return {
    version,
    ready: composition !== null,
    checks,
    total,
    blocks,
    refusal,
    may,
    submit,
    withdraw: () => {
      setRefusal(null);
      setConfirm({ kind: "withdraw" });
    },
    approve,
    giveBack,
    deviation,
    dialogs,
  };
}
