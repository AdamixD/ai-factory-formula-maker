# Research: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

The technical decisions of this plan. The spec's Clarifications hold the product owner's answers
(Q1–Q4, the technical defaults and the clarify answer on totals); these decisions build on them.
Precedents: US-12 (`specs/097-…`) and US-13 (`specs/109-…`), core v0.4.1's `af-fastapi` and
report-service's published contract 0.5.0 (`AdamixD/ai-factory-report-service`,
`contracts/openapi.yaml`).

## R1 – One slice for the canon tag `outputs`

- **Decision**: a new slice `api/app/outputs/` holds the three operations of the tag `outputs`:
  - `rules.py`: the batch masses, the INCI order, the card's refusals and the deviation text,
    without a database;
  - `repository.py`: the version with its formula, the superseding version, the accepted deviations
    with their applied limits and the names of the users;
  - `service.py`: the reads, the export and its wait;
  - `schemas.py`: `FormulaSheet`, `SheetLine`, `InciList`, `BatchSize`, `FormulaSheetExportInput`;
  - `router.py`, included in `app/routes.py`.

  The composition comes from US-12's `compositions.service.build` (the phases and lines in order,
  water q.s. with its computed share, the total), so the sheet shows the same lines and shares as
  the composition.
- **Rationale**: one slice per canon tag (US-12 R1, US-13 R1). Reusing `build` keeps one
  computation of the q.s. share and the total.
- **Alternatives**: put the reads into `app/formulas/` – rejected: a third tag in one slice.

## R2 – The client of report-service

- **Decision**: a package `api/app/integrations/report_service/`:
  - `records.py`: `RecipeCardInput` with its `Phase`, `PhaseItem`, `Deviation` and `BatchSize`,
    as Pydantic models of report-service's contract 0.5.0 (`extra="forbid"`, decimal strings);
    `Report` as a `SourceRecord` (`app.core.adapters`) for its answers;
  - `client.py`: `ReportServiceClient` with `create_recipe_card(card) -> Report`,
    `get_report(id) -> Report` and `download(id) -> bytes`, each through
    `upstream.client("report-service")`; and a dependency `recipe_cards()` the service takes, so a
    test or gate 3 replaces it.

  The entry in `contracts/upstreams.yaml`:

  ```yaml
  schema: 1
  upstreams:
    - name: report_service
      description: report-service renders the formula sheet as a recipe card PDF (US-14, FR-38)
      base-url-env: REPORT_SERVICE_URL
      mode: oidc-client-credentials
      in-idp: true
      audience: api://report-service
      timeout-seconds: 10
  ```

  The name is `report_service` (the schema allows `^[a-z][a-z0-9_]*$`). formula-maker holds the
  roles `RecipeCard.Writer` and `Report.Reader` of report-service as an application: report-service's
  `contracts/idp.yaml` lists formula-maker as a member of both. formula-maker's own
  `contracts/idp.yaml` does not repeat its upstreams (af-fastapi), but declares the service's
  `client` (`private_key_jwt`, key id `formula-maker-1`) that calls them (review R1-4).
- **Rationale**: GR-AUTH-001, GR-AUTH-002, GR-AUTH-007, GR-AUTH-008; P6 (client credentials, no user
  token sent on). A dependency is what gate 3 overrides (af-fastapi).
- **Alternatives**:
  - `oidc-delegated` with the user's token – rejected: P6 says client credentials, and
    report-service's roles are given to applications;
  - a generated client from report-service's contract – rejected: three calls, and the stack has no
    client generator for Python.

## R3 – Order of the checks

- **Decision**: every operation of the slice:
  1. reads the version by its public identifier: unknown, or discarded, is 404 `formula-version-not-found`,
     as US-12's `getComposition` answers (a discarded variant has no composition, BR-26);
  2. the role is checked by `require_role` before (403);
  3. 409 `version-not-approved` when the version is neither approved nor superseded (BR-19, BR-20).

  The export then, still before any call to report-service:
  4. 409 `batch-mass-zero` for the first line, in the sheet's order, whose mass rounds to 0.0 g; the
     detail names the raw material's code and trade name (P5);
  5. 409 `sheet-total-not-exact` when the version's total share is not exactly 100 %; the detail gives
     the total in the clarified wording (FR-015).
- **Rationale**: a caller learns about a version's state only if they may read it (US-12 R5). The
  spec's User Story 1 scenario 6 and User Story 3 scenario 4 list a discarded version among the
  refused ones; it answers 404 as every read of its composition does, so the spec says "unknown or
  discarded: not found".
- **Alternatives**: 409 for a discarded version – rejected: the composition read already answers 404
  for it, and the sheet is built from that composition.

## R4 – Batch masses (FR-017 of the register, BR-17)

- **Decision**: `rules.mass(share, size)` = share × size / 100, rounded half up to 0.1 g when the size
  is at most 10 000 g, to 1 g above (`Decimal.quantize` with `ROUND_HALF_UP`); a q.s. line with its
  computed share. The total mass is the sum of the rounded masses. Masses are answered with one
  decimal (`GramQuantity`, "3500.0", above 10 kg "12345.0").
- **Rationale**: the prototype's `batch.ts` in decimals: the same rounding, exact arithmetic.
- **Alternatives**: round the total – rejected: the prototype sums the rounded masses (FR-17 shows
  the difference from the batch size).

## R5 – The export operation

- **Decision**: `POST /v1/formula-versions/{formulaVersionId}/formula-sheet/export`,
  `operationId: exportFormulaSheet`, role `Formula.Reader`, tag `outputs`, body
  `FormulaSheetExportInput { batchSizeGramQty: WholeGramBatchSize }`, answer `200 application/pdf`
  (`type: string, contentMediaType: application/pdf`) with `Content-Disposition: attachment;
  filename*=UTF-8''<formula number>-v<version>-<batch size>g.pdf"` (RFC 5987, since a formula number
  may hold Polish letters). Statuses: 401, 403, 404, 409, 422, 502,
  504. `x-preconditions: [version-not-approved, batch-mass-zero, sheet-total-not-exact]`.
- **Rationale**:
  - a POST, because the export creates a report in report-service each time (not safe, not
    idempotent), like the canon's other steps (`/submit`, `/approve`);
  - a body instead of a query parameter, so the batch size is a schema with its invariant;
  - a separate operation, because `getFormulaSheet` keeps its JSON and its 0.1 g (technical
    defaults).
- **Alternatives**:
  - `GET …/formula-sheet` with `Accept: application/pdf` – rejected: one operation with two batch
    size formats;
  - `GET …/formula-sheet.pdf` – rejected: an unsafe GET.

## R6 – The whole-gram batch size: an invariant of the request

- **Decision**: a schema `WholeGramBatchSize` (a decimal string of whole grams, pattern
  `^[1-9][0-9]{0,6}$`) with `x-invariants: [export-batch-size]` and a vector
  `tests/vectors/export-batch-size.json` (codes `export-batch-size-format`,
  `batch-size-below-minimum`, `batch-size-above-maximum`, as `batch-size`). Its registry entries:
  `app/invariants.py` and the prototype's `web/src/domain/invariants.ts` with a
  `WholeGramBatchSizeSchema` in `web/src/domain/decimal.ts` (the US-13 lesson: a new vector needs
  both registries). `batch-size` gets its registry entry in `app/invariants.py` now that
  `getFormulaSheet` is built (its "only planned operations" skip ends).
- **Rationale**: a business rule that maps an input to valid or invalid is an invariant with a
  vector (core FR-29); the range is checked as its own codes, as `batch-size` does, so a size over
  1 000 kg is a 422 with `batch-size-above-maximum`.
- **Alternatives**: the pattern alone (`^(1000000|[1-9][0-9]{0,5})$`) without a vector – rejected:
  a rule without a vector is not shared with the client, and its codes would differ from
  `batch-size`'s.

## R7 – The card (`RecipeCardInput`)

- **Decision**: `rules.card(sheet, …)` maps the sheet to report-service's input:

  | Card field | From |
  |---|---|
  | `code` | the formula number |
  | `name` | the formula name |
  | `version` | the version number as text ("3") |
  | `productType` | the version's product type (`leave_on`, `rinse_off`) |
  | `approvedAt` | the approval time's date in Europe/Warsaw (`app.common.types`) |
  | `batchSize` | `{value: grams / 1000 with up to three decimals, unit: "kg"}` ("5", "0.001", "1000") |
  | `phases[]` | one per phase: `phase` the letter, `name` the description, `items[]` |
  | `items[]` | one per line: `inci` the raw material's INCI name, `tradeName`, `percent` the share (q.s. at its computed share, normalised: "70", "0.5"), `massGrams` the mass, `rawMaterialCode` |
  | `allergens` | `[]`, and no `allergenHeading` (Q2) |
  | `approverName` | the approver's name (`user_account.user_name`, else the subject) |
  | `supersededBy` | for a superseded version "v<n> z <dd.mm.rrrr>" of the replacing version, else null |
  | `deviations` | one per accepted deviation: `subject` the INCI name, `description` R8's text; null when none |

  A phase without lines is left out (report-service wants at least one item per phase), and an
  empty phase description (allowed, `phase_desc` 0..60) reads "Faza A" (found in implementation).
  The phase is sent as its upper-case letter.

  The share strings and the mass strings fit report-service's patterns: a share has at most three
  decimals (BR-03), a mass at most one (R4) and is over 0 (R3 step 4).
- **Rationale**: Q2, Q3, FR-38; report-service's FR-20 prints these fields as sent.
- **Alternatives**: `version` as "v3" – rejected: the card prints its own label before it.

## R8 – The deviation's text (Q3)

- **Decision**: `description` = "Udział łączny {total} % w/w powyżej limitu wewnętrznego {limit} %;
  zaakceptował(a) {name} {date}", with the numbers in Polish format (decimal comma, no trailing
  zeros: "1,2"), the date `yyyy-mm-dd` in Europe/Warsaw. `{limit}` is the applied limit's
  `max_share_pct` when the applied limit of that ingredient is internal and a number; otherwise
  the internal text condition applied ("… powyżej limitu wewnętrznego (warunek: {text}) …"), or,
  with no applied internal limit at all, the phrase without a value ("… powyżej limitu
  wewnętrznego; …"). The total is the deviation's `ingredient_total_share_pct` (the total when it
  was accepted).
- **Rationale**: Q3's example; Polish text is data printed as sent (AGENTS.md: UI translations keep
  their language).
- **Alternatives**: the justification as the description – rejected: Q3 settled the content.

## R9 – Waiting for the card (Q1, P6)

- **Decision**: a setting `REPORT_SERVICE_EXPORT_WAIT_SECONDS` (`Settings.report_service_export_wait_seconds`,
  default 60, from 1 to 110). The export:
  1. `createRecipeCard`; a 202 gives the report's id and state;
  2. reads `getReport` every 0.5 s for the first 5 s, then every 2 s, until it is `available`,
     `failed` or `expired`, or the wait has passed (a monotonic clock; the sleep and the clock are
     injected, so tests do not wait);
  3. on `available`, `downloadReportFile` and answers its bytes.

  Answers:
  - `failed`, `expired`, a refused input (422, 413), a 401 or 403 of report-service, a token the
    identity provider refuses, an answer of the wrong shape (`SourceRejected`), a file that is not
    a PDF, a 404 of the report, a transport error or any other status: **502**;
  - still `queued` or `generating` when the wait has passed, a 429 of report-service, or a
    request that timed out: **504**.

  Each is logged once as `formula_sheet_export_failed` with the report's id, the state or status
  and the error code, never the card or the file (GR-LOG-001, GR-ERR-004); the problem holds only
  `type`, `title`, `status` and `trace_id`. A success is logged as `formula_sheet_exported` with the
  report's id, the page count and the time it took.
- **Rationale**: Q1 (wait ~60 s, a setting; report-service's bound is 120 s); the cap of 110 s keeps
  formula-maker's answer before report-service's own timeout. The polling intervals keep a one-page
  card's wait near report-service's rendering time without flooding its request limit.
- **Alternatives**: a callback (report-service's E8 webhook) – deferred there; a two-step export –
  rejected by Q1.

## R10 – 502 and 504 in the canon

- **Decision**: `exportFormulaSheet` lists `502` (report-service failed, refused or answered wrongly)
  and `504` (not ready within the export wait) with core's `Problem`, as core ADR-0063 (proposed)
  describes for an operation served from an upstream. The router raises them as
  `HTTPException(502)` and `HTTPException(504)`; `app.core.problems` turns them into problems with
  only `trace_id` (GR-ERR-004). No other operation lists them.
- **Rationale**: af-fastapi: a failure the canon does not name stays a 500, so the canon names
  these two; the client tells "could not be prepared" (502) from "not ready in time" (504) by the
  status (FR-009).
- **Alternatives**: 500 for every failure – rejected: the user could not tell a timeout from a
  failure, and the spec asks for both messages.

## R11 – Contract 0.5.0

- **Decision**:
  - `getFormulaSheet` and `getInciList` lose `x-planned: US-14` and list
    `x-preconditions: [version-not-approved]`; `getFormulaSheet` keeps `x-invariants` through its
    `BatchSize` parameter;
  - `exportFormulaSheet` is new (R5), with the schemas `FormulaSheetExportInput` and
    `WholeGramBatchSize` (R6);
  - the objects nested in `FormulaSheet.supersededBy`, `.phases` and `.deviations` become named
    components `SheetSupersession`, `SheetPhase` and `SheetDeviation` with the same shape (US-12's
    precedent: Pydantic exports nested models as components), and `FormulaSheet.totalSharePct`
    becomes a `ShareSum`, as an approved version may total up to 100.01 % (BR-01), which
    `SharePercent` refuses (both found in implementation);
  - `info.version` 0.5.0 and a section "Changes from 0.4.0";
  - by the contract rules' table two changes are breaking (`x` in 0.x): the new `x-preconditions`
    code `version-not-approved` of `getFormulaSheet` and `getInciList`, and `FormulaSheet.totalSharePct`
    widened to `ShareSum`; the spec names them (FR-012), and the pull request carries `Not breaking: …`,
    as both operations were planned and never served and the third is new (review R1-1).
- **Rationale**: core v0.4.1 contract rules; GR-GIT-009.
- **Alternatives**: 0.4.1 – rejected: the new `x-preconditions` code is breaking by the contract
  rules' table, so 0.x moves its `x`.

## R12 – Gate 3 and the tests

- **Decision**:
  - `api/tests/contract/overrides.py` (the product's) replaces `recipe_cards` with a fake that makes
    every card available at once and answers a minimal PDF (`%PDF-1.7` …), never a real URL or
    secret (af-fastapi);
  - the slice's tests replace it with a scripted fake: available, failed, slow (beyond the wait with
    an injected clock), 422, 429, 401, a transport error, a non-PDF file; and record the card it
    received, which the tests compare field by field;
  - one test runs the real `ReportServiceClient` against `httpx2.MockTransport` answering
    report-service's contract shapes, with the token source replaced by the in-process issuer
    (`tests/oidc_issuer.py`), so the upstream entry, the paths and the parsing are tested;
  - unit tests of `rules.py`: masses at 1 g, 5 kg, 10 kg, 10.0001 kg and 1 000 kg (SC-001), the INCI
    order, the card mapping, the deviation text.
- **Rationale**: SC-001 to SC-004; report-service is not deployed yet (its T-05).

## R13 – Living documents

- **Decision**: in this pull request:
  - `docs/domain-model.md`: BR-20 gains the export's two refusals (a line of 0.0 g, a total not exactly
    100 %) with their sources (#79 P5, the clarify answer of 2026-12-11);
  - `docs/structure.md`: the `outputs` slice and `integrations/report_service/`;
  - `docs/tech.md`: the upstream report-service, `REPORT_SERVICE_URL` and the export wait;
  - `api/.env.example`: `REPORT_SERVICE_URL=` and `REPORT_SERVICE_EXPORT_WAIT_SECONDS=60`;
  - `docs/roadmap.md`: US-14 in progress (done in the first commit).

  The data model does not change: the sheet and the INCI list are computed values of
  `docs/data-model.md` already, and nothing is stored.
- **Rationale**: constitution II.
