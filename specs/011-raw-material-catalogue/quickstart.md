# Quickstart: Raw material catalogue and ingredient dictionary with limits

## Run

```bash
cd web
npm ci
npm run dev   # http://localhost:5173
```

Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`.

## Walkthrough (product owner)

1. Sign in as **Tomasz Wróbel** (Technolog) → "Surowce": 17 active raw materials by code; type
   "glycerin" → S-002, S-003 and S-012; open S-003 → Glycerin 100 %, used in BL-05. No edit actions.
2. "Słownik INCI": Phenoxyethanol leave-on 0,800 % wewn., rinse-off 1,000 % prawny; Niacinamide
   5,000 % wewn.; Parfum "wg IFRA" prawny; Citric Acid with its conditions; Aqua "bez ograniczeń";
   Ethylhexylglycerin "brak danych". Filter "Do weryfikacji".
3. Switch to **Anna Kowal** (Senior technolog) → "Surowce" → "Dodaj surowiec": a new raw material
   gets S-018; change its supplier; delete it (prices left the catalogue with T-01, CR-002). Open S-011 → "Usuń" says it is
   used in formulas; "Oznacz jako nieaktywny" names the formulas count; choose "Nieaktywny" in the Stan filter.
4. Switch to **Ewa Lis** (Regulatory) → Ethylhexylglycerin → set the internal leave-on limit to
   0,300 % with a source; lower Phenoxyethanol's internal leave-on limit (a confirmation asks
   first); Aqua → "Potwierdź aktualność"; add and delete an ingredient; try to rename Glycerin.
5. Sign in as **Julia Bąk** (Marketing): no "Surowce" or "Słownik INCI" in the menu; their
   addresses show "Brak dostępu".

## Expected results

The values of research.md R5; every refused action explains why; every screen is in Polish.
