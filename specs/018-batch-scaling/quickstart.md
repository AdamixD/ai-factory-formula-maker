# Quickstart: Batch scaling and batch cost

How to see and check US-07 on the prototype. Data model: [data-model.md](data-model.md).

## Run

```bash
cd web
npm ci
npm run dev        # http://localhost:5173, mocks in the browser
```

## Walkthrough (one line per user story)

1. **Masses**: sign in as Tomasz Wróbel, open KN-07: "Partia" shows 5 kg, S-001 "3611,5 g",
   "Suma mas 4999,0 g", "Różnica −1,0 g" and the amber note; choose "250 kg" → S-001 "180,575
   kg"; type 1,5 kg → 1 500 g; type 0 → the field says why.
2. **No cost**: the batch cost and the raw material prices were removed by T-01 (#24, CR-002, FR-18
   withdrawn); "Partia" shows masses only.

## Checks

```bash
cd web
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```

Baselines: `npm run e2e:update -- e2e/formula-batch.spec.ts` renders them in the pinned
container (twice, the same images); CI confirms them.
