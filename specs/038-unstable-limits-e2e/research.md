# Research: Stable acceptance test of the compliance flag after a limit change

## R1 – Why the test fails now and then

- **Decision**: the cause is the test's wait after "Zapisz limit"
  (`web/e2e/formula-limits.spec.ts:108`), not the application.
- **Evidence**:
  - `getByRole("heading", { level: 1, name: "Xanthan Gum" })` matches names that contain the
    text; the limit form's own heading is "Xanthan Gum: limit wewnętrzny Leave-on"
    (`web/src/features/ingredients/LimitForm.tsx:181`), so the wait passes before the save ends.
  - The next line waits for no notice; when the save has not answered yet, it passes at once.
  - The notice "Zapisano limit: …" (`LimitForm.tsx:175`) is then added during the move to
    "Receptury". `checkState` (`web/e2e/state.ts:103`, protected) dispatches a window `blur` when
    a notice is shown, so that a slow capture does not catch it leaving; Base UI pauses the
    notices' timers on `blur` (`node_modules/@base-ui/react/toast/viewport/ToastViewport.mjs:71`)
    and resumes them only on a `focus` that never comes. The notice stays, and line 119 fails after
    15 s with `toHaveCount` "1" – the failure of develop run 47392960366, attempt 1 (dark). Its
    page snapshot shows the notice "Zapisano limit: wewnętrzny Leave-on" on BL-05's page.
  - The trace of the passing attempt 2 shows the other order: the wait at line 109 saw the notice
    and took 5.8 s until it left.
  - Reproduced locally with a scratch copy of the test whose `fetch` delays the PUT of the limit:
    60 ms – the edge of the window (the CI failure once in 3 runs, later none in 3); 80 ms – the CI
    failure on every run (the notice stays); 120, 180, 300, 600 and 1,500 ms – the
    list is reached before the save and still shows BL-05 "Niezgodna z aktualnym limitem" (every
    run).
- **"Maximum update depth exceeded"** in the same log is printed by the unit test
  `src/app/bootstrap.test.tsx` ("mounts the app when the mocks start", passing) in the vitest step,
  another process before Playwright; it is not reproduced locally and has nothing to do with this
  test. It appears once in every recent `react.yml` run, green ones included, so it cannot explain
  a failure that comes and goes. "The service did not answer" is the expected error of
  `src/components/blocks/states.test.tsx`. Follow-up: #41 (type Bug).
- **Alternatives considered**: a render loop in the application (rejected: no such error in the
  e2e run, the page snapshot is complete and correct); slow mocks in CI (they only widen the window
  of the race).

## R2 – What the test waits for

- **Decision**: after "Zapisz limit" the test waits for the notice of the saved limit
  (`[data-slot="toast"]` with the text "Zapisano limit: wewnętrzny Leave-on") to be visible, then
  for the ingredient page's heading with `exact: true`, then (as before) for the notice to leave.
  The notice is added just before the move to the ingredient page and stays 5 s, so the first wait
  always finds it.
- **Rationale**: each wait now depends on the save having ended; the later waits are unchanged.
- **Alternatives considered**: `exact: true` alone (rejected: does not prove the notice was already
  added when the next wait runs); waiting for the URL (same); a longer timeout or a retry (rejected
  by the spec, FR-003); closing the notice with its button (changes what the test does and leaves
  the race at the list).

## R3 – How to prove it

- **Decision**: (a) red/green with the scratch copy and the delayed save (80, 180, 1,500 ms, at least 3 runs
  each; 60 ms is the edge of the race window and fails only now and then), not committed; (b) the real test, 30 runs in a row per colour mode
  (`--repeat-each=30`), in the pinned container used by CI, without baselines (the comparison is
  CI's job); (c) one CI run of `react.yml` on the pull request.
- **Rationale**: (a) makes the race deterministic, (b) matches CI's environment and its slower
  emulation on this machine.

### Results (2026-12-04, macOS host, project `dark`, scratch copy with the save delayed)

| Delay of the save | Current wait (T001, red) | Fixed wait (T003, green) |
|---|---|---|
| 40 ms | 5 of 5 passed (the save ends before the first wait) | – |
| 60 ms | 1 of 3 failed earlier, 3 of 3 passed later (the edge of the window) | 5 of 5 passed |
| 80 ms | 5 of 5 failed: the notice stays, `toHaveCount` got "1" (the CI failure) | 5 of 5 passed |
| 100 ms | 5 of 5 failed (4 × the notice stays, 1 × BL-05 still flagged) | 5 of 5 passed |
| 180 ms | 3 of 3 failed: BL-05 still flagged in the list | 5 of 5 passed |
| 1,500 ms | 3 of 3 failed: BL-05 still flagged in the list | 5 of 5 passed |

The scratch spec was deleted after the runs.

### Repeated runs (T004, 2026-12-04)

The fixed case, unchanged application, in the pinned container
`mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc…` (linux/amd64, as in CI), without
retries (`retries: 0`, so a single failure counts):
`npx playwright test e2e/formula-limits.spec.ts -g "raises the limit back" --repeat-each=30` –
**60 passed, 0 failed** (30 light, 30 dark, 8.9 min). The whole file on the host: 10 passed.

## R4 – The second unstable state: "TN-03 without phase B" (2026-12-05)

- **Evidence**: on the pull request's first CI run (47441509266, head f5d56a2) the page capture
  "TN-03 without phase B" of `web/e2e/formula-editor.spec.ts` US4 failed in dark with 203,131
  pixels (15%) different and passed on its retry. The actual and the expected image show the same
  content – phase B removed, "Dodaj fazę B", the notice "Usunięto fazę B" – with the page scrolled
  about 525 px apart.
- **Cause**: the scroll position at the capture is not fixed. Measured over 8 runs on the host:
  the page is at 0 or 813 px when the phase menu is clicked (the test waits only for the
  composition table, so the sections above "Skład" may still be loading; when the menu's button is
  below the fold, the click scrolls to it) and at 0 or 888 px after the removal. The state is
  right; a page capture of it is unstable by nature, like the earlier states of this file that
  moved to `{ region }` ("phase with lines refused", the dialogs).
- **Tried** (in the pinned container, not committed): (1) wait until no section of the page is
  loading (no `status` named "Wczytywanie …" or "Sprawdzanie …") before the phase menu is used –
  the scroll at the click and after the removal is then 0 every time (10 of 10) and the section
  "Skład" starts at 331 px; (2) capture the section "Skład" after the notice has left, as the
  state "five phases A–E" does. (2) needs a 5 s wait for the notice, which took the test past
  Playwright's default 30 s in the emulated container (the run stopped inside the next
  `closeToasts`, so it first looked like a notice that never leaves).
- **Result**: still unstable. The section capture (968 × 977 px) gives two different images over
  repeated runs, in both colour modes and with (1) in place: only its bottom row differs (968
  pixels, up to 25 levels per channel – the next section's border at a varying sub-pixel offset),
  far over the comparison's 25 pixels. Two renders in a row can agree and the next ten still
  flip. The emulated container also missed the first assertion after `page.goto` (5 s) in 2 to 5
  of 20 runs.
- **Decision** (the product owner's rule of 2026-12-05): the cause is not the wait of #38 and its
  fix is larger (why a section capture's edge moves by a sub-pixel; whether CI's native runner
  shows it; possibly `checkState` of core, which rounds positions of popups only), so it stays
  with #43, P2. This pull request leaves `formula-editor.spec.ts` unchanged; its CI run passed on
  a rerun of the failed job (47441509266, attempt 2).
