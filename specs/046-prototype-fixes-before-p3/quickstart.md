# Quickstart: The product owner's fixes of prototype v1 before P3

Prerequisites: `web/` installed (`npm ci`), the dev server (`npm run dev`, port 5173).

## 1. The different total in the comparison (FR-36)

1. Sign in as Tomasz Wróbel (technologist), open KN-07, tick v3 A and v3 B in "Wersje" and choose
   "Porównaj" (or open `/formulas/KN-07/compare?left=v3A&right=v3B`).
2. The row "Suma % w/w" shows 99,980 and 100,000 and the badge "inna suma +0,020".
3. "Zamień strony": the badge reads "inna suma −0,020".
4. Compare v3 C and v2 after the steps of `web/e2e/formula-variants.spec.ts` US1: "Brak różnic",
   no badge in "Suma % w/w".

## 2. The line dialog with the q.s. error (#15 R7-1)

1. As Tomasz Wróbel on KN-07 v3 A: "Akcje: S-001 Woda demineralizowana w fazie A" → "Zmień", tick
   q.s., "Zapisz linię".
2. "Dodaj surowiec do fazy C": find S-001, choose it, tick q.s., "Dodaj surowiec".
3. The summary "Wystąpił problem" wraps its message within the dialog; "Anuluj" and "Dodaj
   surowiec" are fully inside the card; selecting the summary's item focuses "q.s.".

## 3. The "W toku" filter with a pending deviation request (#27 R3-3)

1. As Tomasz Wróbel open `/formulas/KN-07?version=3A`, "Poproś o odstępstwo: Phenoxyethanol",
   give a justification, send.
2. Change person to dr Piotr Nowicki (head of R&D), "Receptury": KN-07 shows "Odstępstwo do
   decyzji".
3. Filter "W toku" by "Szkic" only: KN-07 is listed (v3 A is a draft with the pending request);
   by "Odstępstwo do decyzji" only: KN-07 is listed too.

## 4. The editor test (#43)

```bash
cd web
npx playwright test e2e/formula-editor.spec.ts -g "US4"
npm run e2e:update -- --timeout=120000 --retries=2 e2e/formula-editor.spec.ts -g "US4"   # pinned container, run twice: no file changes the second time
```

Then the web pipeline of the pull request passes the capture "TN-03 without phase B" on the
first attempt, in both colour modes.

## Checks

```bash
cd web && npm run lint && npm run typecheck && npm test && npm run build
```
