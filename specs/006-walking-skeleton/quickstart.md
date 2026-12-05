# Quickstart – 006 walking skeleton

## Run
```bash
cd web
npm ci
npm run dev        # http://localhost:5173
```

## Validate
1. Open the app: the start screen shows "Zaloguj się"; pick Tomasz Wróbel → the formula list
   with eight formulas; KN-07 shows "v2 Zatwierdzona" and "v3 Szkic" (spec US1).
2. Menu: Receptury, Surowce, Słownik INCI; Surowce opens the raw material catalogue (US2; until
   US-02 it showed "Ekran w przygotowaniu").
3. Account menu → switch to Julia Bąk: menu only Receptury; seven formulas without "W toku"
   and "Autor"; TN-03 absent (US1 AS5, US2 AS2).
4. Type "KN" → KN-07 only; filter "W toku" = Przesłana → ŻM-04; "Wersja obowiązująca" =
   Niezgodna z aktualnym limitem → BL-05; reload keeps the filters (US3).
5. Open KN-07 → "Szczegóły receptury" with v3, v2, v1 (US4).
6. "Wyloguj" → start screen; opening `/formulas` returns to it (US2 AS5).

## Checks (in `web/`)
```bash
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```
Screenshots are compared only in CI's container; new baselines come from the CI run
(`npm run e2e:accept -- <run id>`).
