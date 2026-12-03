# Quickstart: Batch scaling and batch cost

How to see and check US-07 on the prototype. Data model: [data-model.md](data-model.md).

## Run

```bash
cd web
npm ci
npm run dev        # http://localhost:5173, mocks in the browser
```

## Walkthrough (one line per user story)

1. **Masses**: sign in as Tomasz Wróbel, open KN-07: "Partia" shows 5 kg, S-001 "3 611,5 g",
   "Suma mas 4 999,0 g", "Różnica −1,0 g" and the amber note; choose "250 kg" → S-001 "180,575
   kg"; type 1,5 kg → 1 500 g; type 0 → the field says why.
2. **Cost**: in the same section S-005 "2 150,00" PLN/kg and "21,50 zł"; batch cost "76,39 zł",
   "15,28 zł/kg"; "Ceny z katalogu, najstarsza z dnia 02.09.2026".

## Checks

```bash
cd web
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```

Baselines: `npm run e2e:update -- e2e/formula-batch.spec.ts` renders them in the pinned
container (twice, the same images); CI confirms them.
