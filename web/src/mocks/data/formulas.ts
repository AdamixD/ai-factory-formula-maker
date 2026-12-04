import { type Formula, FormulaSchema, type FormulaVersion, type ProductType } from "@/domain/formula";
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

type Draft = Pick<FormulaVersion, "version" | "createdAt" | "changedAt"> & { author: string; letter?: string };

type SeedRecord = Partial<Pick<FormulaVersion, "deviations" | "history">>;

type SeedVersion = Omit<FormulaVersion, "productType">;

const draft = ({ author, letter = "A", ...v }: Draft, state: "draft" | "submitted" = "draft", record: SeedRecord = {}): SeedVersion => ({
  ...v,
  letter,
  state,
  author: ref(author),
  approver: null,
  approvedAt: null,
  deviationAccepted: false,
  notCompliant: false,
  editors: [ref(author)],
  deviations: record.deviations ?? [],
  history: record.history ?? [],
  acknowledgements: [],
});

const approved = (
  { author, ...v }: Draft,
  approval: { by: string; at: string; superseded?: boolean; deviationAccepted?: boolean },
  record: SeedRecord = {},
): SeedVersion => ({
  ...v,
  letter: null,
  state: approval.superseded ? "superseded" : "approved",
  author: ref(author),
  approver: ref(approval.by),
  approvedAt: approval.at,
  deviationAccepted: approval.deviationAccepted ?? false,
  notCompliant: false,
  editors: [ref(author)],
  deviations: record.deviations ?? [],
  history: [...(record.history ?? []), { type: "approved", by: ref(approval.by), at: approval.at, acknowledged: [] }],
  acknowledgements: [],
});

const KR15_JUSTIFICATION = "Konserwacja przy pH 6,0 wymaga 0,95 %; to poniżej limitu prawnego 1,0 %.";
const KN07_V3B_FROM = "v2";
const ML09_RETURN = "Za wysoka lepkość w próbie laboratoryjnej – proszę zmniejszyć udział zagęstnika w fazie B.";

type SeedFormula = { number: string; name: string; productType: ProductType; versions: SeedVersion[] };

export function seedFormulas(): Formula[] {
  const formulas: SeedFormula[] = [
    {
      number: "KN-07",
      name: "Krem nawilżający 50 ml",
      productType: "leave-on",
      versions: [
        draft({ version: 3, letter: "B", author: "u-kamil-duda", createdAt: "2026-12-01", changedAt: "2026-12-01" }, "submitted", {
          history: [
            { type: "created", by: ref("u-kamil-duda"), at: "2026-12-01", from: KN07_V3B_FROM },
            { type: "submitted", by: ref("u-kamil-duda"), at: "2026-12-02" },
          ],
        }),
        draft({ version: 3, author: "u-tomasz-wrobel", createdAt: "2026-10-14", changedAt: "2026-10-14" }),
        approved({ version: 2, author: "u-tomasz-wrobel", createdAt: "2026-06-15", changedAt: "2026-07-01" }, { by: "u-anna-kowal", at: "2026-07-10" }),
        approved(
          { version: 1, author: "u-tomasz-wrobel", createdAt: "2026-02-20", changedAt: "2026-03-09" },
          { by: "u-anna-kowal", at: "2026-03-18", superseded: true },
        ),
      ],
    },
    {
      number: "SR-11",
      name: "Serum z niacynamidem",
      productType: "leave-on",
      versions: [approved({ version: 1, author: "u-anna-kowal", createdAt: "2026-09-08", changedAt: "2026-09-25" }, { by: "u-magdalena-sowa", at: "2026-10-02" })],
    },
    {
      number: "KR-15",
      name: "Krem na noc",
      productType: "leave-on",
      versions: [
        approved(
          { version: 1, author: "u-tomasz-wrobel", createdAt: "2026-08-19", changedAt: "2026-09-15" },
          { by: "u-magdalena-sowa", at: "2026-09-24", deviationAccepted: true },
          {
            deviations: [
              {
                inci: "Phenoxyethanol",
                total: 950,
                justification: KR15_JUSTIFICATION,
                requestedBy: ref("u-tomasz-wrobel"),
                requestedAt: "2026-09-16",
                decision: { accepted: true, by: ref("u-piotr-nowicki"), at: "2026-09-18", comment: null },
                lapsed: false,
              },
            ],
            history: [
              { type: "deviation-requested", by: ref("u-tomasz-wrobel"), at: "2026-09-16", inci: "Phenoxyethanol", total: 950, justification: KR15_JUSTIFICATION },
              { type: "deviation-accepted", by: ref("u-piotr-nowicki"), at: "2026-09-18", inci: "Phenoxyethanol", total: 950 },
            ],
          },
        ),
      ],
    },
    {
      number: "BL-05",
      name: "Balsam do ciała",
      productType: "leave-on",
      versions: [
        approved({ version: 1, author: "u-kamil-duda", createdAt: "2026-04-22", changedAt: "2026-05-12" }, { by: "u-anna-kowal", at: "2026-05-20" }),
      ],
    },
    {
      number: "SZ-02",
      name: "Szampon micelarny",
      productType: "rinse-off",
      versions: [approved({ version: 1, author: "u-kamil-duda", createdAt: "2026-05-18", changedAt: "2026-06-03" }, { by: "u-magdalena-sowa", at: "2026-06-12" })],
    },
    {
      number: "ŻM-04",
      name: "Żel myjący do twarzy",
      productType: "rinse-off",
      versions: [
        draft({ version: 2, author: "u-kamil-duda", createdAt: "2026-11-17", changedAt: "2026-11-28" }, "submitted", {
          history: [{ type: "submitted", by: ref("u-kamil-duda"), at: "2026-11-28" }],
        }),
        approved({ version: 1, author: "u-kamil-duda", createdAt: "2026-01-20", changedAt: "2026-02-04" }, { by: "u-anna-kowal", at: "2026-02-11" }),
      ],
    },
    {
      number: "ML-09",
      name: "Mleczko do demakijażu",
      productType: "rinse-off",
      versions: [
        draft({ version: 2, author: "u-magdalena-sowa", createdAt: "2026-11-24", changedAt: "2026-11-26" }, "draft", {
          history: [
            { type: "submitted", by: ref("u-magdalena-sowa"), at: "2026-11-25" },
            { type: "returned", by: ref("u-anna-kowal"), at: "2026-11-26", comment: ML09_RETURN },
          ],
        }),
        approved({ version: 1, author: "u-magdalena-sowa", createdAt: "2026-03-16", changedAt: "2026-03-30" }, { by: "u-anna-kowal", at: "2026-04-08" }),
      ],
    },
    {
      number: "TN-03",
      name: "Tonik złuszczający",
      productType: "leave-on",
      versions: [draft({ version: 1, author: "u-kamil-duda", createdAt: "2026-11-30", changedAt: "2026-11-30" })],
    },
  ];
  return formulas.map(({ productType, versions, ...formula }) => FormulaSchema.parse({ ...formula, versions: versions.map((v) => ({ ...v, productType })) }));
}
