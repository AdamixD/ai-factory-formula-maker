# Research: The prototype's domain and mocks on the contract

Facts from the contract 0.3.5 and core v0.3.5 (the lock's tag) on `develop` at `0f6b3f9`. Every
product decision is in the spec's Clarifications; these are the technical ones.

## R1 – Core's runner and registry

- **Decision**: take core v0.3.5's react template files `src/test/vectors.ts`,
  `src/test/vectors.test.ts`, `src/domain/invariants.test.ts` unchanged and `src/domain/invariants.ts`
  with the product's 15 entries; add `ajv` 8.20.0 (the template's version) as a dev dependency.
- **Rationale**: the product was made before core shipped the runner (it has `yaml` but not `ajv`);
  sync never writes template files. The runner reads `../contracts/openapi.yaml` to let planned
  invariants wait, but every entry exists, so none waits (T-08 row: "an entry for every vector").
- **Alternatives**: entries only for the invariants built operations reach – rejected: the row asks
  for all, and the prototype implements every rule already.

## R2 – Where the rules live

- **Decision**: a rule of the request is a domain schema whose refine names the vector's code
  (`PositiveSharePercentSchema`, `BatchSizeSchema`, `FormulaLineInputSchema`, `LimitFormSchema`,
  `DeviationDecisionInputSchema`, `verificationDateSchema`, the non-blank texts of `nonBlankText`);
  a rule over stored state is a domain function (`sumOf` for the total, `qsLineRefusal`,
  `twiceInPhase`, `nextLetter`, `formulaNumberTaken`). The mock's 422 takes the code of a refine
  (`params.code`) and otherwise Zod's issue code, as the backend takes Pydantic's error type.
- **Rationale**: core's build rules ("The registry only wraps", "A refine sets its code with
  params"); the mock then answers the vector's code at the field without a second mapping.
- **Alternatives**: `min(1)` for a blank text with a code map in the registry – rejected: the mock
  would answer `too_small`, not the vector's code.

## R3 – Decimals

- **Decision**: `web/src/domain/decimal.ts` holds the contract's patterns and the conversions
  `thousandthsOf`/`percentOf` (shares) and `decigramsOf`/`gramsOf` (masses), written without
  trailing zeros like the backend ("0.8", "92.5", "100"). Sums, the tolerance, limits and batch
  masses compare integers.
- **Rationale**: core ADR-0051 and GR-API-001; the backend answers the value as stored without
  trailing zeros (`docs/tech.md` "Decimals").

## R4 – Ids and addresses

- **Decision**: fixed UUIDs for the sample records, by kind (`web/src/mocks/data/ids.ts`: the first
  group names the kind, the last the number); random ones for records created at run time. Routes
  take `$formulaId`, `$rawMaterialId`, `$ingredientId`; `?version=` and the comparison's
  `left`/`right` take a version's id (`z.uuid()`); the formula list's filters keep their values
  ("leave-on", "rinse-off").
- **Rationale**: the contract addresses every record by its `id` and has no read by number or code;
  fixed sample ids keep the tests' addresses stable.

## R5 – The session and the roles

- **Decision**: `/v1/me` answers `CurrentUser` with the roles of `ROLES_OF_GROUP` (ADR-0002's
  table); the stand-in sign-in's `/api/users` answers the sample people with their group; the shell
  shows the business role from the roles (`groupsOf`) and the initials from the name.
- **Rationale**: the contract has no business roles; ADR-0002 assigns each group its application
  roles, so a single group is recovered exactly from its roles.

## R6 – Codes of the operations planned for US-13

The contract names no 409 codes yet for the approval operations (x-planned US-13) and the outputs
(x-planned US-14). The mock answers these **provisional** codes, the prototype's proposal for US-13's
feature grilling – never contract codes: the contract decides them in US-13, where core Bug #486 adds
`x-preconditions` for such state refusals (product owner 2026-12-10). T-08 changes no contract and adds
no extension. The mock's handlers say so where they answer them (`PROVISIONAL` in
`web/src/mocks/handlers/http.ts`).

| Operation | Code | When |
|---|---|---|
| submit | `version-not-draft` | the version is not a draft |
| submit | `total-missing`, `total-excess`, `total-overflow` | the vector `formula-total` |
| withdraw, approve, return | `version-not-submitted` | the version is not submitted |
| approve | `limit-exceeded` | a legal excess, or an internal one without a valid accepted deviation |
| approve | `warning-not-acknowledged` | a warning of the version is not acknowledged |
| requestDeviation, decideDeviation | `version-not-open` | the version is neither a draft nor submitted |
| requestDeviation | `ingredient-not-in-version`, `deviation-legal-limit`, `deviation-not-needed`, `deviation-pending` | no such ingredient; over a legal limit; not over the internal one; a request waits |
| decideDeviation | `deviation-not-requested` | the deviation waits for no decision |
| takeOver | `version-not-draft`, `version-own` | not a draft; the caller is its author |
| discard | `version-not-draft` | not a draft (another author: 403) |
| copy | `version-discarded`, `formula-number-taken` | a discarded source; the vector |
| getInciList, getFormulaSheet | `version-not-approved` | the version was never approved (BR-20) |

## R7 – A stale page

- **Decision**: the approval steps send no state; a step the version's current state refuses (409)
  is worded "Wersja zmieniła się – odśwież stronę." as before. A take-over first reads the formula
  and refuses with "Wariant ma już innego autora." when another author took the draft over since
  the page showed it; a discard of a draft taken over meanwhile is the API's 403, worded the same.
- **Rationale**: the contract's take-over has no body and takes a draft over from whoever is its
  author now; the accepted prototype refused that case (US-09 spec Edge Cases).
- **Alternatives**: accept the take-over from the new author – rejected: changes an accepted flow.

## R8 – Answers of the steps

- **Decision**: the steps answer the version (`VersionChanged`, `requestDeviation`) or the formula
  (`discard`, `copy`); the page then reads the formula again (an approval also supersedes and
  closes other versions) and, when that read fails, merges the answered version (`withVersion`).
  A product type change reloads the composition, whose limit check the API computes.
