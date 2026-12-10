import type { Deviation, VersionEvent } from "@/domain/approval";
import { type Formula, FormulaSchema, type FormulaVersion, type ProductType } from "@/domain/formula";
import { formulaId, FORMULA_NUMBERS, ingredientId, PERSON_IDS, sampleId, versionId } from "./ids";
import { ref } from "./users";

// The sample formulas of the prototype (specs/006-walking-skeleton/data-model.md). KN-07 follows
// SRC-06@v1 (v3 drafted by Tomasz Wróbel on 14.10); the other seven are fictitious and together
// cover every state. Their compositions are in ./compositions.ts (US-03) and agree with what is
// stated here: KN-07 v3 holds Sensiva SC 50 (Ethylhexylglycerin, no limit) and Parfum ("wg IFRA")
// as in the sheet, KR-15 holds Phenoxyethanol 0.950 % (deviation accepted by dr Piotr Nowicki),
// BL-05 Xanthan Gum above its lowered internal limit and Glycerin from S-002 and S-003, SR-11
// Niacinamide 4.950 %, SZ-02 citric acid in phases A and C and Parfum. Every version has its
// formula's product type (specs/017-limit-check, spec Assumptions); the compliance flag is never
// stored: the mock computes it on every read from the applied limits (./applied-limits.ts).
//
// RECONSTRUCTED for the prototype (US-05, specs/020-version-approval research R7), not in the
// source materials: every approved and superseded version has one approval event at its approval
// date and no warning acknowledgements (none were recorded before the tool); KR-15 v1 has the
// deviation for Phenoxyethanol 0.950 % requested by Tomasz Wróbel and accepted by dr Piotr
// Nowicki before its approval; ŻM-04 v2 was submitted by Kamil Duda on 28.11; ML-09 v2 was
// submitted by Magdalena Sowa on 25.11 and returned by Anna Kowal on 26.11 with a comment.
//
// Variants (US-06, specs/029-parallel-variants research R10): the drafts made before variants are
// variant A of their version; the approved and superseded versions have no letter. INVENTED for
// the prototype, not in the source materials: KN-07 v3 B, started from v2 by Kamil Duda on 01.12
// and submitted on 02.12, with less Phenoxyethanol and more Sensiva SC 50 (./compositions.ts).
//
// The sample dates have no time of day: each event happened at 10:00 UTC of its day.

type SampleNumber = (typeof FORMULA_NUMBERS)[number];

/** A sample day as the API's timestamp. */
const at = (day: string) => `${day}T10:00:00Z`;

type Dates = { versionSeqNum: number; created: string; changed: string; author: string; letter?: string };
type SeedRecord = { deviations?: Deviation[]; history?: VersionEvent[]; source?: string | null };
type SeedVersion = Omit<FormulaVersion, "productTypeCode" | "id"> & { key: string };

const draft = ({ author, letter = "A", versionSeqNum, created, changed }: Dates, status: "draft" | "submitted" = "draft", record: SeedRecord = {}): SeedVersion => ({
  key: `${versionSeqNum}${letter}`,
  versionSeqNum,
  variantLetterCode: letter,
  versionStatusCode: status,
  author: ref(author),
  auditCreateTs: at(created),
  lastChangeTs: at(changed),
  approvedBy: null,
  approvalTs: null,
  discardedBy: null,
  discardTs: null,
  sourceFormulaVersionId: record.source ?? null,
  notCompliantFlag: false,
  editors: [ref(author)],
  deviations: record.deviations ?? [],
  acknowledgements: [],
  history: record.history ?? [],
});

const approved = ({ author, versionSeqNum, created, changed }: Dates, approval: { by: string; day: string; superseded?: boolean }, record: SeedRecord = {}): SeedVersion => ({
  key: `${versionSeqNum}`,
  versionSeqNum,
  variantLetterCode: null,
  versionStatusCode: approval.superseded ? "superseded" : "approved",
  author: ref(author),
  auditCreateTs: at(created),
  lastChangeTs: at(changed),
  approvedBy: ref(approval.by),
  approvalTs: at(approval.day),
  discardedBy: null,
  discardTs: null,
  sourceFormulaVersionId: null,
  notCompliantFlag: false,
  editors: [ref(author)],
  deviations: record.deviations ?? [],
  acknowledgements: [],
  history: [...(record.history ?? []), { versionEventTypeCode: "approved", performedBy: ref(approval.by), eventTs: at(approval.day), acknowledged: [] }],
});

const event = (versionEventTypeCode: VersionEvent["versionEventTypeCode"], by: string, day: string, rest: Partial<VersionEvent> = {}): VersionEvent => ({
  versionEventTypeCode,
  performedBy: ref(by),
  eventTs: at(day),
  ...rest,
});

const { tomasz, kamil, anna, magdalena, piotr } = PERSON_IDS;

const KR15_JUSTIFICATION = "Konserwacja przy pH 6,0 wymaga 0,95 %; to poniżej limitu prawnego 1,0 %.";
const ML09_RETURN = "Za wysoka lepkość w próbie laboratoryjnej – proszę zmniejszyć udział zagęstnika w fazie B.";
const PHENOXYETHANOL = { ingredientId: ingredientId("Phenoxyethanol"), inciName: "Phenoxyethanol", ingredientTotalSharePct: "0.95" };
const KN07_V2 = { id: versionId("KN-07", "2"), formulaNum: "KN-07", versionName: "v2" };

type SeedFormula = { formulaNum: SampleNumber; formulaName: string; productTypeCode: ProductType; versions: SeedVersion[] };

export function seedFormulas(): Formula[] {
  const formulas: SeedFormula[] = [
    {
      formulaNum: "KN-07",
      formulaName: "Krem nawilżający 50 ml",
      productTypeCode: "leave_on",
      versions: [
        draft({ versionSeqNum: 3, letter: "B", author: kamil, created: "2026-12-01", changed: "2026-12-01" }, "submitted", {
          source: KN07_V2.id,
          history: [event("created", kamil, "2026-12-01", { relatedFormulaVersion: KN07_V2 }), event("submitted", kamil, "2026-12-02")],
        }),
        draft({ versionSeqNum: 3, author: tomasz, created: "2026-10-14", changed: "2026-10-14" }),
        approved({ versionSeqNum: 2, author: tomasz, created: "2026-06-15", changed: "2026-07-01" }, { by: anna, day: "2026-07-10" }),
        approved({ versionSeqNum: 1, author: tomasz, created: "2026-02-20", changed: "2026-03-09" }, { by: anna, day: "2026-03-18", superseded: true }),
      ],
    },
    {
      formulaNum: "SR-11",
      formulaName: "Serum z niacynamidem",
      productTypeCode: "leave_on",
      versions: [approved({ versionSeqNum: 1, author: anna, created: "2026-09-08", changed: "2026-09-25" }, { by: magdalena, day: "2026-10-02" })],
    },
    {
      formulaNum: "KR-15",
      formulaName: "Krem na noc",
      productTypeCode: "leave_on",
      versions: [
        approved(
          { versionSeqNum: 1, author: tomasz, created: "2026-08-19", changed: "2026-09-15" },
          { by: magdalena, day: "2026-09-24" },
          {
            deviations: [
              {
                id: sampleId("deviation", 1),
                ...PHENOXYETHANOL,
                deviationStatusCode: "accepted",
                justificationDesc: KR15_JUSTIFICATION,
                requestedBy: ref(tomasz),
                requestTs: at("2026-09-16"),
                decidedBy: ref(piotr),
                decisionTs: at("2026-09-18"),
                decisionCommentDesc: null,
              },
            ],
            history: [
              event("deviation_requested", tomasz, "2026-09-16", { ...PHENOXYETHANOL, commentDesc: KR15_JUSTIFICATION }),
              event("deviation_accepted", piotr, "2026-09-18", PHENOXYETHANOL),
            ],
          },
        ),
      ],
    },
    {
      formulaNum: "BL-05",
      formulaName: "Balsam do ciała",
      productTypeCode: "leave_on",
      versions: [approved({ versionSeqNum: 1, author: kamil, created: "2026-04-22", changed: "2026-05-12" }, { by: anna, day: "2026-05-20" })],
    },
    {
      formulaNum: "SZ-02",
      formulaName: "Szampon micelarny",
      productTypeCode: "rinse_off",
      versions: [approved({ versionSeqNum: 1, author: kamil, created: "2026-05-18", changed: "2026-06-03" }, { by: magdalena, day: "2026-06-12" })],
    },
    {
      formulaNum: "ŻM-04",
      formulaName: "Żel myjący do twarzy",
      productTypeCode: "rinse_off",
      versions: [
        draft({ versionSeqNum: 2, author: kamil, created: "2026-11-17", changed: "2026-11-28" }, "submitted", { history: [event("submitted", kamil, "2026-11-28")] }),
        approved({ versionSeqNum: 1, author: kamil, created: "2026-01-20", changed: "2026-02-04" }, { by: anna, day: "2026-02-11" }),
      ],
    },
    {
      formulaNum: "ML-09",
      formulaName: "Mleczko do demakijażu",
      productTypeCode: "rinse_off",
      versions: [
        draft({ versionSeqNum: 2, author: magdalena, created: "2026-11-24", changed: "2026-11-26" }, "draft", {
          history: [event("submitted", magdalena, "2026-11-25"), event("returned", anna, "2026-11-26", { commentDesc: ML09_RETURN })],
        }),
        approved({ versionSeqNum: 1, author: magdalena, created: "2026-03-16", changed: "2026-03-30" }, { by: anna, day: "2026-04-08" }),
      ],
    },
    {
      formulaNum: "TN-03",
      formulaName: "Tonik złuszczający",
      productTypeCode: "leave_on",
      versions: [draft({ versionSeqNum: 1, author: kamil, created: "2026-11-30", changed: "2026-11-30" })],
    },
  ];
  return formulas.map(({ formulaNum, formulaName, productTypeCode, versions }) =>
    FormulaSchema.parse({
      id: formulaId(formulaNum),
      formulaNum,
      formulaName,
      formulaStatusCode: "in_use",
      copiedFrom: null,
      versions: versions.map(({ key, ...v }) => ({ ...v, id: versionId(formulaNum, key), productTypeCode })),
    }),
  );
}
