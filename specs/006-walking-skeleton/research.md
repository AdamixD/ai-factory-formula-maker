# Research – 006 walking skeleton

All decisions below are technical; the product decisions are in `spec.md` › Clarifications.

## R1 – Sign-in and the signed-in person on mocks
- **Decision**: The mocks keep a session: `POST /api/session { userId }` signs a sample person in,
  `GET /api/me` returns them (401 without a session), `DELETE /api/session` signs out,
  `GET /api/users` lists the people of the sign-in picker. The mock stores the session in the
  page's `sessionStorage` (key `mock-session`), like `mock-scenario`, so a reload keeps it for
  the tab and end-to-end tests can start signed in. A `SessionProvider` in `src/lib/session.tsx`
  loads `/api/me` once and exposes `user`, `signIn`, `signOut` through `useSession()`.
- **Rationale**: The product owner asked for a sign-in like the company single sign-on with the
  person read from a "who am I" resource; P3 replaces the mock with the real directory without
  touching screens. `lib/` is shared code that lint keeps away from `features/` and `app/`, and
  both the shell (in `app/`) and the formulas feature need the person.
- **Alternatives**: a role kept only in React state (lost on reload, no `/me`); the session in
  the router context (features may not import the router).

## R2 – Rights
- **Decision**: `src/domain/user.ts` holds the roles and a table of rights per role
  (`formulas.view`, `formulas.viewWork` – drafts, submitted versions and authors –,
  `rawMaterials.view`, `rawMaterials.edit`, `ingredients.view`, `ingredients.edit`) with `can(role, right)`.
  The shell builds the menu from it, routes guard screens with it, and the mocks filter what
  marketing receives (a real API filters on the server, so the screens never hide data that
  arrived).
- **Rationale**: one table for FR-20 that later stories extend (review, deviations, export).

## R3 – Routes and the sign-in gate
- **Decision**: Root route without a shell; `/sign-in` (start screen and person picker,
  `?redirect=` keeps the requested page); a pathless layout route `app` renders the shell and
  sends a person without a session to `/sign-in`; under it `/` → `/formulas`, `/formulas`,
  `/formulas/$number`, `/raw-materials`, `/ingredients`. Each guarded page is wrapped in
  `RequireRight` (in `app/routes.tsx`): without the right it shows a "Brak dostępu" state with a
  link to the formula list. A quick switch keeps the page when the new person has its right,
  otherwise it opens `/formulas`. Addresses stay English (code terms); every visible text is
  Polish (NFR-01).
- **Alternatives**: `beforeLoad` redirects (need the session in the router context, async
  load before every navigation).

## R4 – The catalogue showcase keeps the template shell
- **Decision**: `/catalogue` stays outside the product's shell and sign-in, inside a
  `ReferenceShell` in `src/app/` that renders the `AppShell` exactly as the template did
  (application "Product", groups Operate/Administration, Anna Nowak, English texts). The
  locale follows the address (`src/app/showcase.ts`): English on `/catalogue`, Polish
  everywhere else, so one set of providers serves both (two nested `AppProviders` would mount
  two toasters). The reference links must keep distinct addresses so only "UI catalogue" is
  marked current; they lead into the product (`/formulas`, `/raw-materials`, `/ingredients`),
  which then speaks Polish (review round 1, R1-1, R1-13).
- **Rationale**: the screenshots of `e2e/catalogue.spec.ts` are core's baselines
  (`e2e/__screenshots__/catalogue.spec.ts/`, CI `Catalogue`); they capture the whole viewport,
  shell included, so the product's own shell (Polish, its menu, its people) would break them and
  the product may not change them. Observation for core: the showcase baselines bind every
  product to the template's shell.
- **Verification**: screenshots of `/catalogue` taken locally before and after the change are
  compared pixel by pixel (same machine, same fonts); CI compares with the baselines.
- **Alternatives**: changing the baselines (forbidden); `test.fixme` (hides a gate).

## R5 – Filters of the list
- **Decision**: The data table filters one column per filter with one value per row. The list
  has derived columns `current` (`compliant`, `not-compliant`, `none`), `inProgress` (`draft`,
  `submitted`, `none`) and `productType`, each with its filter; cells show the version number
  with the state badge (custom cell from `StatusBadge`). Search looks in number and name.
  Default sort by number (`tableSearch({ sort: "number" })`). Marketing's columns leave out
  `inProgress` and `author`, and its filters leave out `inProgress`.
- **Rationale**: the block's `oneOf` filter compares one value per row; the product owner's
  "stan" and "tylko niezgodne" map to the two version columns (spec Clarifications).

## R6 – Language
- **Decision**: The product uses the locale `pl`; only `/catalogue` uses `en` (R4, `src/app/showcase.ts`). Product texts are Polish
  literals in `features/*/labels.ts` and the components; block texts come from the `pl`
  dictionary.

## R7 – Removing the reference pages
- **Decision**: Delete tasks, activity and settings (features, domain, api, handlers, seed,
  e2e specs and baselines) as `docs/structure.md` describes. `e2e/shell.spec.ts`,
  `e2e/states.spec.ts`, `e2e/motion.spec.ts` (row motion: a filter change on `/formulas`) and
  `e2e/check-state.spec.ts` move to the product's pages; `e2e/scenario.ts` lists the new
  endpoints; a helper `e2e/session.ts` starts a test signed in as a sample person.
- **Baselines**: no Docker locally; new baselines come from the first CI run
  (`npm run e2e:accept -- <run id>`), reviewed before they are committed.

## R8 – Sample data
- **Decision**: `src/mocks/data/users.ts` (seven people) and `src/mocks/data/formulas.ts`
  (eight formulas with their versions, dates and people; data-model.md lists them).
  Compositions (phases, lines) arrive with US-03 and must agree with what this story states
  (KN-07 v3 = SRC-06@v1; KR-15 Phenoxyethanol 0.950 % with deviation; BL-05 Xanthan Gum above
  the lowered internal limit, Glycerin from S-002 and S-003; SR-11 Niacinamide 4.950 %;
  SZ-02 citric acid in phases A and C and Parfum).
