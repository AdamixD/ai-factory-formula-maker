# Quickstart: Formula editor

How to see and check US-03 on the prototype. Data model: [data-model.md](data-model.md).

## Run

```bash
cd web
npm ci
npm run dev        # http://localhost:5173, mocks in the browser
```

Changes last until the page is reloaded.

## Walkthrough (one line per user story)

1. **Composition and live total**: sign in as Tomasz Wróbel, open KN-07: v3 shows the 14 lines of
   the sheet and "Suma 99,980 %" with "Brakuje 0,020 %"; change the water to 72,25 → "W
   tolerancji"; add S-017 to phase C at 0,5, move it up, remove it.
2. **Water q.s.**: in KN-07 v3, "Zmień" the water line of phase A, tick q.s. → 72,250 "q.s.",
   total 100,000 %; raise MCT Oil to 81 → red "Pozostałe składniki przekraczają 100 % o …".
3. **Create a formula**: as Kamil Duda, "Nowa receptura" → KR-16, "Krem pod oczy", leave-on →
   the formula page with draft v1 and empty phases A, B, C; try KN-07 → refused.
4. **Phases**: in TN-03 v1 (Kamil Duda), remove the empty phase B, add it back, add D, describe
   it, remove it.
5. **Read-only and inactive**: as Anna Kowal mark S-012 inactive; as Tomasz open KN-07 v3 → the
   warning and "Nieaktywny"; as Ewa Lis open KN-07 → no actions; choose v1 in "Wersja".

## Checks

```bash
cd web
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```

The end-to-end specs `e2e/formula-editor.spec.ts` and `e2e/formula-new.spec.ts` end every state
with `checkState`; their baselines come from CI (`npm run e2e:accept -- <run id>`).
