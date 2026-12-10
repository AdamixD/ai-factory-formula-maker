# Implementation Plan: The prototype's domain and mocks on the contract, with the invariant registry

**Branch**: `feat/102-prototype-contract` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/102-prototype-contract/spec.md`

## Summary

Rewrite the prototype's domain (`web/src/domain/`) in the shapes of `contracts/openapi.yaml` 0.3.5,
move the mocks to the contract's `/v1` operations with public ids and problem documents, move the
API client and the screens onto the new shapes while keeping their texts and flows, and add core's
invariant runner with a registry entry for each of the 15 vectors (research R1, R2). Decimals become
strings with integer arithmetic (R3); pages are addressed by ids (R4); the session carries the
application roles of ADR-0002 (R5).

## Technical Context

**Language/Version**: TypeScript 6, React 19 (the `react` stack of core v0.3.5)

**Primary Dependencies**: Zod 4, MSW 3, TanStack Router; new dev dependency `ajv` 8.20.0 (core's
template, R1)

**Storage**: the mocks' in-memory store (`web/src/mocks/store.ts`)

**Testing**: Vitest (unit, mocks, screens, vectors), Playwright (end-to-end, `checkState`)

**Target Platform**: the browser prototype on mocks

**Project Type**: web application; this change touches `web/` and the docs of the item only

**Constraints**: no change of the contract or the backend (FR-011); screens as accepted (FR-010);
decimals as strings (core ADR-0051); core-managed files untouched (`components/`, `styles/`,
`e2e/state.ts`)

**Scale/Scope**: 15 domain modules, 7 mock handler modules, 5 API modules, about 40 screen files and
their tests

## Constitution Check

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/102-prototype-contract`, issue #102, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/roadmap.md` (T-08 done), `docs/structure.md` and `docs/tech.md` (the prototype on the contract, its registry, ids and refusals) change in this pull request | pass |
| III. Stable identifiers | no new ID; cited FR rows unchanged | pass |
| IV. Sources | no source material touched | pass |
| V. Stages and gates | roadmap row through `af-roadmap` rules; P5 gate unaffected | pass |
| VI. One API canon | the canon does not change; the prototype follows it | pass |
| VII. Core-managed layers | core's template files taken unchanged (R1); no managed file changes | pass |
| VIII. Decisions recorded | the product owner's answers in the Clarifications; the US-13 code proposal in research R6, no contract change | pass |

Re-check after design: unchanged, pass.

## Project Structure

```text
web/
├── package.json, package-lock.json      ajv 8.20.0 (dev)
├── e2e/ids.ts                           the sample ids for the tests' addresses
├── e2e/*.spec.ts                        addresses by id, the people's ids
└── src/
    ├── domain/                          contract shapes: decimal.ts, product-type.ts (new),
    │                                    user.ts, ingredient.ts, raw-material.ts, formula.ts,
    │                                    composition.ts, approval.ts, limit-check.ts, inci.ts,
    │                                    batch.ts, sheet.ts, draft.ts, variant.ts, comparison.ts,
    │                                    change.ts; invariants.ts and invariants.test.ts (core, R1)
    ├── test/vectors.ts, vectors.test.ts core's runner (R1); api.ts, samples.ts test helpers
    ├── mocks/data/ids.ts                fixed sample ids (R4); the seed data in contract shapes
    ├── mocks/store.ts, handlers/*.ts    `/v1` operations, problem documents with codes (R6)
    ├── api/*.ts                         the contract's operations; refusals as status and codes
    ├── lib/refusals.ts                  the Polish words of the codes (new)
    └── features/, app/, lib/            the screens on the new shapes
```

**Structure Decision**: the existing `web/` layout of `docs/structure.md`; one new shared module
`lib/refusals.ts` for the words of the refusal codes.

## Complexity Tracking

None.
