import { HttpResponse, http } from "msw";
import { z } from "zod";
import type { ApprovalEvent } from "@/domain/approval";
import { today } from "@/domain/change";
import { discardsFormula, mayCopy, mayDiscard, mayTakeOver } from "@/domain/draft";
import { findVersion, type Formula, FormulaInputSchema, type FormulaVersion, VersionStateSchema, versionKey, versionName } from "@/domain/formula";
import type { User } from "@/domain/user";
import { changeVersions, keyOf, nextLineId, store, withFlags } from "../store";
import { newFormula, numberRefusal } from "./formulas";
import { authorise, forbidden, notFound, parse, refused } from "./http";

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-35; BR-12, BR-26;
// specs/034-copy-take-over-discard data-model.md › Mock endpoints, research R1, R2, R5). As in the
// approval actions, the body carries what the screen showed, so nobody acts on a stale page.

const base = "/api/formulas/:number/versions/:version";
const STALE = "Wersja zmieniła się – odśwież stronę.";
const NOT_DRAFT = "Wariant nie jest już szkicem.";
const OTHER_AUTHOR = "Wariant ma już innego autora.";

/** What the screen showed: the version's state and its author (spec Edge Cases: a stale page). */
const ShownSchema = z.object({ state: VersionStateSchema, author: z.string().min(1) });
const CopySchema = FormulaInputSchema.pick({ number: true, name: true });

interface Target {
  formula: Formula;
  version: FormulaVersion;
}

/**
 * The version of the path, provided the screen saw its current state and author; otherwise the
 * reason, which the screen shows while it reloads the formula (spec Edge Cases).
 */
function target(params: Record<string, unknown>, shown: z.infer<typeof ShownSchema>): Target | Response {
  const formula = store.formulas.find((f) => f.number === params.number);
  const version = formula ? findVersion(formula, String(params.version)) : undefined;
  // The formula was discarded meanwhile with its last variant: the page learns why (spec Edge Cases).
  if (!formula && store.reservedNumbers.has(String(params.number))) return refused(NOT_DRAFT);
  if (!formula || !version) return notFound("formula version");
  if (version.state !== shown.state) return refused(shown.state === "draft" ? NOT_DRAFT : STALE);
  if (version.author.id !== shown.author) return refused(OTHER_AUTHOR);
  return { formula, version };
}

const person = (user: User) => ({ id: user.id, name: user.name });
const withEvent = (v: FormulaVersion, event: ApprovalEvent): FormulaVersion => ({ ...v, history: [...v.history, event] });

/** A discarded variant: on record without deviations or acknowledgements, with who and when (BR-26). */
const discarded = (v: FormulaVersion, user: User, at: string): FormulaVersion =>
  withEvent({ ...v, state: "discarded", deviations: [], acknowledgements: [], changedAt: at }, { type: "discarded", by: person(user), at });

export const draftHandlers = [
  // take over a draft variant (FR-23; Clarification 1)
  http.post(`${base}/take-over`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, ShownSchema);
    if (input instanceof Response) return input;
    const found = target(params, input);
    if (found instanceof Response) return found;
    const { formula, version } = found;
    if (version.author.id === user.id) return refused("To już Twój wariant.");
    if (version.state !== "draft") return refused("Przejąć można tylko wariant w stanie Szkic.");
    if (!mayTakeOver(user, version)) return forbidden("Only another technologist takes over a draft");
    const taker = person(user);
    const changed = changeVersions(formula.number, (versions) =>
      versions.map((v) =>
        versionKey(v) === versionKey(version)
          ? withEvent(
              {
                ...v,
                author: taker,
                // The previous author stays among the editors (four eyes, BR-09); the taker joins them.
                editors: v.editors.some((e) => e.id === taker.id) ? v.editors : [...v.editors, taker],
                changedAt: today(),
              },
              { type: "taken-over", by: taker, at: today(), from: v.author },
            )
          : v,
      ),
    );
    return HttpResponse.json(changed);
  }),

  // discard a draft variant, and the formula with its last version (FR-35; Clarifications 2, 3)
  http.post(`${base}/discard`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, ShownSchema);
    if (input instanceof Response) return input;
    const found = target(params, input);
    if (found instanceof Response) return found;
    const { formula, version } = found;
    if (version.state !== "draft") return refused("Odrzucić można tylko wariant w stanie Szkic.");
    if (!mayDiscard(user, version)) return forbidden("Only the author discards a draft");
    const at = today();
    if (discardsFormula(formula, version)) {
      // The formula leaves every screen; its record stays with the reserved number (BR-12, BR-26, NFR-02).
      const record = {
        ...formula,
        versions: formula.versions.map((v) => (versionKey(v) === versionKey(version) ? discarded(v, user, at) : v)),
      };
      store.formulas = store.formulas.filter((f) => f.number !== formula.number);
      for (const v of formula.versions) store.compositions.delete(keyOf(formula.number, versionKey(v)));
      store.reservedNumbers.set(formula.number, { by: person(user), at, formula: record });
      return HttpResponse.json({ formula: null });
    }
    store.compositions.delete(keyOf(formula.number, versionKey(version)));
    const changed = changeVersions(formula.number, (versions) =>
      versions.map((v) =>
        versionKey(v) === versionKey(version) ? discarded(v, user, at) : v,
      ),
    );
    return HttpResponse.json({ formula: changed });
  }),

  // copy a version into a new formula (FR-22; Clarification 4)
  http.post(`${base}/copy`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const source = store.formulas.find((f) => f.number === params.number);
    const version = source ? findVersion(source, String(params.version)) : undefined;
    if (!source || !version) return notFound("formula version");
    if (!mayCopy(user, version)) return refused("Odrzuconego wariantu nie można skopiować.");
    const input = await parse(request, CopySchema);
    if (input instanceof Response) return input;
    const taken = numberRefusal(input.number);
    if (taken) return refused(taken, "number");
    // Deviations and acknowledgements belong to the source's composition (Clarification 4).
    const formula = newFormula({ ...input, productType: version.productType }, user, [
      { type: "copied", by: person(user), at: today(), formula: source.number, version: versionName(version) },
    ]);
    const phases = store.compositions.get(keyOf(source.number, versionKey(version))) ?? [];
    store.compositions.set(
      keyOf(formula.number, "1A"),
      phases.map((phase) => ({ ...phase, lines: phase.lines.map((line) => ({ ...line, id: nextLineId() })) })),
    );
    store.formulas = [...store.formulas, formula];
    return HttpResponse.json(withFlags(formula), { status: 201 });
  }),
];
