import { HttpResponse, http } from "msw";
import { z } from "zod";
import {
  type ApprovalEvent,
  approvalBlocks,
  approvedWithDeviation,
  CommentSchema,
  deviationOf,
  deviationRequestRefusal,
  mayAuthor,
  mayDecideDeviation,
  mayReview,
  submissionRefusal,
  warningsToAcknowledge,
} from "@/domain/approval";
import { today } from "@/domain/change";
import { totalOf } from "@/domain/composition";
import { type Formula, type FormulaVersion, VersionStateSchema } from "@/domain/formula";
import { inciKey } from "@/domain/limit-check";
import type { User } from "@/domain/user";
import { appliedLimitsNow, changeVersions, checkOf, compositionOf, keyOf, store } from "../store";
import { authorise, forbidden, invalid, notFound, parse, refused } from "./http";

// The approval of a formula version (US-05; FR-12…FR-15, FR-29, FR-32; specs/020-version-approval
// data-model.md › Rules the mock enforces, research.md R6). Every body carries the state the screen
// showed; another current state answers 409 so nobody acts on a stale page (spec FR-014). Every
// action answers the whole formula with its flags.

const base = "/api/formulas/:number/versions/:version";
const STALE = "Wersja zmieniła się – odśwież stronę.";

const StateSchema = z.object({ state: VersionStateSchema });
const ApproveSchema = StateSchema.extend({ acknowledged: z.array(z.string()) });
const ReturnSchema = StateSchema.extend({ comment: CommentSchema });
const RequestSchema = StateSchema.extend({ inci: z.string().min(1), justification: CommentSchema });
const DecisionSchema = StateSchema.extend({ accept: z.boolean(), comment: z.string().trim().max(500, "Najwyżej 500 znaków").optional() });

/** Thousandths of a percent with 3 decimals and a decimal comma, as the screens show them. */
const percent = (thousandths: number) => (thousandths / 1000).toFixed(3).replace(".", ",");

interface Target {
  formula: Formula;
  version: FormulaVersion;
}

/** The version of the path, provided the screen saw its current state. */
function target(params: Record<string, unknown>, shownState: string): Target | Response {
  const formula = store.formulas.find((f) => f.number === params.number);
  const version = formula?.versions.find((v) => v.version === Number(params.version));
  if (!formula || !version) return notFound("formula version");
  if (version.state !== shownState) return refused(STALE);
  return { formula, version };
}

const person = (user: User) => ({ id: user.id, name: user.name });

/** Changes one version (and, through `others`, the rest) and answers the formula. */
function answer({ formula, version }: Target, change: (v: FormulaVersion) => FormulaVersion, others: (v: FormulaVersion) => FormulaVersion = (v) => v): Response {
  const changed = changeVersions(formula.number, (versions) => versions.map((v) => (v.version === version.version ? change(v) : others(v))));
  return HttpResponse.json(changed);
}

const withEvent = (v: FormulaVersion, event: ApprovalEvent): FormulaVersion => ({ ...v, history: [...v.history, event] });

export const approvalHandlers = [
  // submit and withdraw (FR-12, BR-01)
  http.post(`${base}/submit`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, StateSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayAuthor(user, found.version)) return forbidden("Only the author submits a version");
    if (found.version.state !== "draft") return refused("Przesłać do zatwierdzenia można tylko szkic.");
    const composition = compositionOf(found.formula.number, found.version.version);
    if (!composition) return notFound("formula version");
    const refusal = submissionRefusal(totalOf(composition));
    if (refusal) return refused(`Suma składu to ${percent(refusal.total)} %; przesłać można tylko 100,00 % ±0,01 %.`);
    return answer(found, (v) => withEvent({ ...v, state: "submitted" }, { type: "submitted", by: person(user), at: today() }));
  }),
  http.post(`${base}/withdraw`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, StateSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayAuthor(user, found.version)) return forbidden("Only the author withdraws a version");
    if (found.version.state !== "submitted") return refused("Wycofać można tylko przesłaną wersję.");
    return answer(found, (v) => withEvent({ ...v, state: "draft" }, { type: "withdrawn", by: person(user), at: today() }));
  }),

  // approve or return (FR-13, FR-14, FR-29, FR-32; BR-06…BR-09, BR-16)
  http.post(`${base}/approve`, async ({ params, request }) => {
    const user = authorise("formulas.review");
    if (user instanceof Response) return user;
    const input = await parse(request, ApproveSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayReview(user, found.version)) return forbidden("Wersję zatwierdza recenzent, który jej nie edytował.");
    const checks = checkOf(found.formula.number, found.version);
    const block = approvalBlocks(checks, found.version.deviations)[0];
    if (block?.kind === "legal") return refused(`${block.inci} przekracza limit prawny ${percent(block.limit)} %; tej wersji nie można zatwierdzić.`);
    if (block) return refused(`${block.inci} przekracza limit wewnętrzny ${percent(block.limit)} % – wymaga przyjętego odstępstwa.`);
    const warnings = warningsToAcknowledge(checks);
    const missing = warnings.find((inci) => !input.acknowledged.some((a) => inciKey(a) === inciKey(inci)));
    if (missing) return refused(`Potwierdź ostrzeżenie składnika ${missing}.`);
    const at = today();
    const by = person(user);
    store.appliedLimits.set(keyOf(found.formula.number, found.version.version), appliedLimitsNow(found.formula.number, found.version));
    return answer(
      found,
      (v) =>
        withEvent(
          {
            ...v,
            state: "approved",
            approver: by,
            approvedAt: at,
            deviationAccepted: approvedWithDeviation(checks, v.deviations),
            acknowledgements: warnings.map((inci) => ({ inci, by, at })),
          },
          { type: "approved", by, at, acknowledged: warnings },
        ),
      (v) => (v.state === "approved" ? { ...v, state: "superseded" } : v),
    );
  }),
  http.post(`${base}/return`, async ({ params, request }) => {
    const user = authorise("formulas.review");
    if (user instanceof Response) return user;
    const input = await parse(request, ReturnSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayReview(user, found.version)) return forbidden("Wersję zwraca recenzent, który jej nie edytował.");
    return answer(found, (v) => withEvent({ ...v, state: "draft" }, { type: "returned", by: person(user), at: today(), comment: input.comment }));
  }),

  // deviations from internal limits (FR-15; BR-06, BR-07)
  http.post(`${base}/deviations`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, RequestSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayAuthor(user, found.version)) return forbidden("Only the author requests a deviation");
    if (found.version.state !== "draft" && found.version.state !== "submitted") return refused("O odstępstwo można prosić tylko dla szkicu lub przesłanej wersji.");
    const check = checkOf(found.formula.number, found.version).find((c) => inciKey(c.inci) === inciKey(input.inci));
    if (!check) return notFound("ingredient");
    const refusal = deviationRequestRefusal(check, found.version.deviations);
    if (refusal === "legal") return refused(`Od limitu prawnego nie ma odstępstwa (${check.inci}).`);
    if (refusal === "not-over") return refused(`${check.inci} nie wymaga odstępstwa od limitu wewnętrznego.`);
    if (refusal === "pending") return refused(`Prośba o odstępstwo dla ${check.inci} już czeka na decyzję.`);
    const at = today();
    const deviation = { inci: check.inci, total: check.total, justification: input.justification, requestedBy: person(user), requestedAt: at, decision: null };
    return answer(found, (v) =>
      withEvent(
        { ...v, deviations: [...v.deviations.filter((d) => inciKey(d.inci) !== inciKey(check.inci)), deviation] },
        { type: "deviation-requested", by: person(user), at, inci: check.inci, total: check.total, justification: input.justification },
      ),
    );
  }),
  http.post(`${base}/deviations/:inci/decision`, async ({ params, request }) => {
    const user = authorise("deviations.decide");
    if (user instanceof Response) return user;
    const input = await parse(request, DecisionSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    if (!mayDecideDeviation(user, found.version)) return forbidden("Odstępstwo przyjmuje kierownik R&D, który nie edytował wersji.");
    const deviation = deviationOf(found.version.deviations, String(params.inci));
    if (!deviation || deviation.decision) return refused("Brak prośby o odstępstwo do decyzji.");
    const comment = input.comment?.trim() || null;
    if (!input.accept && !comment) return invalid("comment", "Wpisz komentarz");
    const at = today();
    const by = person(user);
    const event: ApprovalEvent = input.accept
      ? { type: "deviation-accepted", by, at, inci: deviation.inci }
      : { type: "deviation-rejected", by, at, inci: deviation.inci, comment: comment ?? "" };
    return answer(found, (v) =>
      withEvent({ ...v, deviations: v.deviations.map((d) => (d === deviation || inciKey(d.inci) === inciKey(deviation.inci) ? { ...d, decision: { accepted: input.accept, by, at, comment } } : d)) }, event),
    );
  }),
];
