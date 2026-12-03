# Review record: 018-batch-scaling

## Round 1 – 2026-12-04 – `ec8b3bd`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | ui | web/src/features/formulas/Batch.tsx:204 | AC US1/1, FR-005 | The note for a composition total outside the tolerance is a neutral default `Alert`, not amber as the spec says, while "Skład" shows the same condition in amber. | open |
| R1-2 | P1 | ui | web/src/features/formulas/Batch.tsx:92 | core ADR-0031 | The quick choices "5 kg" and "250 kg" are outline buttons with `aria-pressed` and no pressed style, so the chosen size is never visible; the catalogue has Toggle Group for this. | open |
| R1-3 | P1 | standards | web/src/features/formulas/search.ts:23 | spec Edge Cases, FR-002 | No test opens a formula page with an invalid `?batch=` and expects the fall-back to 5 kg. | open |
| R1-4 | P2 | standards | web/src/features/formulas/Batch.tsx:180 | – | The default size `50_000` repeats `DEFAULT_BATCH` and the search schema's default. | open |
| R1-5 | P2 | standards | web/src/mocks/store.ts:141 | – | `price ?? 0` and `priceDate ?? "1970-01-01"` hide a missing raw material and would cost it 0 zł with a 1970 date. | open |
| R1-6 | P2 | spec | specs/018-batch-scaling/tasks.md:55 | I | T009 and T010 are unchecked although T009 is delivered. | open |
| R1-7 | P2 | spec | specs/018-batch-scaling/spec.md:70 | spec Edge Cases | A version without lines ("Skład nie ma jeszcze surowców do przeliczenia.") is untested. | open |
| R1-8 | P2 | ui | web/src/features/formulas/Batch.tsx:151 | AC US2/4 | With a q.s. line without a share, "Koszt partii" and "Koszt 1 kg" look complete; the cost of 1 kg is derived from the partial cost. | open |
| R1-9 | P2 | ui | web/src/features/formulas/Batch.tsx:115 | heuristic 4 | "Partia" does not mark the q.s. water line as "Skład" does. | open |
| R1-10 | P3 | standards | web/src/domain/batch.test.ts:65 | – | No exact half case for masses at domain level, and the comment describes cases the test does not assert. | open |
| R1-11 | P3 | standards | web/src/features/formulas/Batch.tsx:183 | – | `totalOf` runs three times per render. | open |
| R1-12 | P3 | standards | web/src/domain/batch.ts:252 | – | An array destructuring only renames two values; its default never applies. | open |
| R1-13 | P3 | spec | web/src/features/formulas/Batch.test.tsx:59 | AC US1/7 | The recompute test keeps only the default size, not another one. | open |
| R1-14 | P3 | spec | specs/018-batch-scaling/plan.md:78 | – | The plan lists `labels.ts` as changed; it is not. | open |
| R1-15 | P3 | ui | web/src/features/formulas/Batch.tsx:61 | ui-patterns/monotonous-spacing | The quick choices sit about 100 px away from the size field they set. | open |
| R1-16 | P3 | ui | web/src/features/formulas/Batch.tsx:173 | ui-patterns/repeated-container-text | The summary term "Ceny" repeats the word of its value "Ceny z katalogu, …". | open |

Verdict: blocked
