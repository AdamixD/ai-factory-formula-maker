import { HttpResponse, http } from "msw";
import type { VersionEvent } from "@/domain/approval";
import { discardsFormula, mayCopy, mayDiscard } from "@/domain/draft";
import { FormulaInputSchema, type FormulaVersion, versionName } from "@/domain/formula";
import type { UserRef } from "@/domain/user";
import { changeVersions, store, versionById, withFlags } from "../store";
import { addFormula, copiedPhases, numberRefusal } from "./formulas";
import { authorise, forbidden, notFound, now, parse, provisional } from "./http";

// Taking over, discarding and copying a draft as contracts/openapi.yaml has them (FR-22, FR-23,
// FR-35; BR-12, BR-26; takeOverFormulaVersion, discardFormulaVersion, copyFormulaVersion). A step
// the version's current state or author does not allow answers 409 or 403, so nobody acts on a
// stale page; a version whose formula was discarded meanwhile is not found. The 409 codes of these
// planned operations (x-planned: US-13) other than the vector's are provisional (`provisional`,
// ./http.ts): the prototype's proposal for US-13's grilling, never contract codes.

const ref = (user: UserRef): UserRef => ({ id: user.id, userName: user.userName });
const withEvent = (v: FormulaVersion, event: VersionEvent): FormulaVersion => ({ ...v, history: [...v.history, event] });

/** A discarded variant: on record without deviations or acknowledgements, with who and when (BR-26). */
const discarded = (v: FormulaVersion, user: UserRef, at: string): FormulaVersion =>
  withEvent(
    { ...v, versionStatusCode: "discarded", deviations: [], acknowledgements: [], discardedBy: ref(user), discardTs: at, lastChangeTs: at },
    { versionEventTypeCode: "discarded", performedBy: ref(user), eventTs: at },
  );

export const draftHandlers = [
  // take over another author's draft variant (FR-23)
  http.post("/v1/formula-versions/:formulaVersionId/take-over", ({ params }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    const { formula, version } = found;
    if (version.versionStatusCode !== "draft") return provisional("version-not-draft", "The version is not a draft.");
    if (version.author.id === user.id) return provisional("version-own", "The caller is the draft's author already.");
    const taker = ref(user);
    const at = now();
    const changed = changeVersions(formula.id, (versions) =>
      versions.map((v) =>
        v.id === version.id
          ? withEvent(
              {
                ...v,
                author: taker,
                // The previous author stays among the editors (four eyes, BR-09); the taker joins them.
                editors: v.editors.some((e) => e.id === taker.id) ? v.editors : [...v.editors, taker],
                lastChangeTs: at,
              },
              { versionEventTypeCode: "taken_over", performedBy: taker, eventTs: at, previousAuthor: v.author },
            )
          : v,
      ),
    );
    return HttpResponse.json(changed?.versions.find((v) => v.id === version.id));
  }),

  // discard one's own draft variant, and the formula with its last version (FR-35)
  http.post("/v1/formula-versions/:formulaVersionId/discard", ({ params }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    const { formula, version } = found;
    if (version.versionStatusCode !== "draft") return provisional("version-not-draft", "The version is not a draft.");
    if (!mayDiscard(user, version)) return forbidden("Only the draft's author discards it.");
    const at = now();
    store.compositions.delete(version.id);
    const closesFormula = discardsFormula(formula, version);
    // A formula whose last version goes is discarded with it: it leaves every screen, its number stays taken (BR-12, BR-26).
    store.formulas = store.formulas.map((f) =>
      f.id === formula.id
        ? { ...f, formulaStatusCode: closesFormula ? "discarded" : f.formulaStatusCode, versions: f.versions.map((v) => (v.id === version.id ? discarded(v, user, at) : v)) }
        : f,
    );
    return HttpResponse.json(withFlags(store.formulas.find((f) => f.id === formula.id)!));
  }),

  // copy a version into a new formula with draft v1 A (FR-22)
  http.post("/v1/formula-versions/:formulaVersionId/copy", async ({ params, request }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    const input = await parse(request, FormulaInputSchema);
    if (input instanceof Response) return input;
    if (!mayCopy(user, found.version)) return provisional("version-discarded", "A discarded variant is not copied.");
    const taken = numberRefusal(input.formulaNum);
    if (taken) return taken;
    // Deviations and acknowledgements belong to the source's composition.
    const copiedFrom = { formulaNum: found.formula.formulaNum, versionName: versionName(found.version) };
    const event: VersionEvent = {
      versionEventTypeCode: "copied",
      performedBy: ref(user),
      eventTs: now(),
      relatedFormulaVersion: { id: found.version.id, ...copiedFrom },
    };
    const formula = addFormula(input, user, { copiedFrom, event, phases: copiedPhases(store.compositions.get(found.version.id) ?? []) });
    return HttpResponse.json(withFlags(formula), { status: 201 });
  }),
];
