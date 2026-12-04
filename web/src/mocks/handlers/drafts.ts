import { HttpResponse, http } from "msw";
import { z } from "zod";
import type { ApprovalEvent } from "@/domain/approval";
import { today } from "@/domain/change";
import { discardsFormula, mayCopy, mayDiscard, mayTakeOver } from "@/domain/draft";
import { findVersion, type Formula, FormulaInputSchema, type FormulaVersion, VersionStateSchema, versionKey, versionName } from "@/domain/formula";
import type { User } from "@/domain/user";
import { changeVersions, keyOf, nextLineId, store, withFlags } from "../store";
import { numberRefusal } from "./formulas";
import { authorise, forbidden, notFound, parse, refused } from "./http";

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-24; BR-12, BR-26;
// specs/034-copy-take-over-discard data-model.md › Mock endpoints, research R1, R2, R5). As in the
// approval actions, the body carries what the screen showed, so nobody acts on a stale page.

const base = "/api/formulas/:number/versions/:version";
const STALE = "Wersja zmieniła się – odśwież stronę.";

const StateSchema = z.object({ state: VersionStateSchema });
const TakeOverSchema = StateSchema.extend({ author: z.string().min(1) });
const CopySchema = FormulaInputSchema.pick({ number: true, name: true });

interface Target {
  formula: Formula;
  version: FormulaVersion;
}

/** The version of the path, provided the screen saw its current state. */
function target(params: Record<string, unknown>, shownState: string): Target | Response {
  const formula = store.formulas.find((f) => f.number === params.number);
  const version = formula ? findVersion(formula, String(params.version)) : undefined;
  if (!formula || !version) return notFound("formula version");
  if (version.state !== shownState) return refused(STALE);
  return { formula, version };
}

const person = (user: User) => ({ id: user.id, name: user.name });
const withEvent = (v: FormulaVersion, event: ApprovalEvent): FormulaVersion => ({ ...v, history: [...v.history, event] });

export const draftHandlers = [
  // take over a draft variant (FR-23; Clarification 1)
  http.post(`${base}/take-over`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, TakeOverSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    const { formula, version } = found;
    if (version.author.id !== input.author) return refused("Wariant ma już innego autora – odśwież stronę.");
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

  // discard a draft variant, and the formula with its last version (FR-24; Clarifications 2, 3)
  http.post(`${base}/discard`, async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, StateSchema);
    if (input instanceof Response) return input;
    const found = target(params, input.state);
    if (found instanceof Response) return found;
    const { formula, version } = found;
    if (version.state !== "draft") return refused("Odrzucić można tylko wariant w stanie Szkic.");
    if (!mayDiscard(user, version)) return forbidden("Only the author discards a draft");
    const at = today();
    if (discardsFormula(formula, version)) {
      store.formulas = store.formulas.filter((f) => f.number !== formula.number);
      for (const v of formula.versions) store.compositions.delete(keyOf(formula.number, versionKey(v)));
      store.reservedNumbers.set(formula.number, { by: person(user), at });
      return HttpResponse.json({ formula: null });
    }
    store.compositions.delete(keyOf(formula.number, versionKey(version)));
    const changed = changeVersions(formula.number, (versions) =>
      versions.map((v) =>
        versionKey(v) === versionKey(version)
          ? withEvent({ ...v, state: "discarded", deviations: [], acknowledgements: [], changedAt: at }, { type: "discarded", by: person(user), at })
          : v,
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
    const date = today();
    const author = person(user);
    const formula: Formula = {
      number: input.number,
      name: input.name,
      versions: [
        {
          version: 1,
          letter: "A",
          state: "draft",
          productType: version.productType,
          author,
          createdAt: date,
          changedAt: date,
          approver: null,
          approvedAt: null,
          deviationAccepted: false,
          notCompliant: false,
          editors: [author],
          // Deviations and acknowledgements belong to the source's composition (Clarification 4).
          deviations: [],
          history: [{ type: "copied", by: author, at: date, formula: source.number, version: versionName(version) }],
          acknowledgements: [],
        },
      ],
    };
    const phases = store.compositions.get(keyOf(source.number, versionKey(version))) ?? [];
    store.compositions.set(
      keyOf(formula.number, "1A"),
      phases.map((phase) => ({ ...phase, lines: phase.lines.map((line) => ({ ...line, id: nextLineId() })) })),
    );
    store.formulas = [...store.formulas, formula];
    return HttpResponse.json(withFlags(formula), { status: 201 });
  }),
];
