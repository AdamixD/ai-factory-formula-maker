# Quickstart: Live limit check, product type of a version and the compliance flag

How to see and check US-04 on the prototype. Data model: [data-model.md](data-model.md).

## Run

```bash
cd web
npm ci
npm run dev        # http://localhost:5173, mocks in the browser
```

Changes last until the page is reloaded.

## Walkthrough (one line per user story)

1. **Limit check**: sign in as Tomasz Wróbel, open KN-07: under the total "Limity składników"
   starts with Phenoxyethanol 0,900 % "Przekroczony limit wewnętrzny o 0,100 %" and the S-011
   line carries a mark; change S-011 to 0,8 → "W limicie", the mark is gone; to 1,2 → red
   "Przekroczony limit prawny o 0,200 %"; Ethylhexylglycerin "Brak danych" and Parfum "wg IFRA"
   wait for the approver; Aqua "Bez ograniczeń".
2. **Product type**: in KN-07 v3, "Zmień typ produktu" → confirm rinse-off → Phenoxyethanol 0,900 %
   "W limicie" at 1,000 % wewnętrzny; the formula list still shows KN-07 as leave-on (v2 in force).
3. **Compliance flag**: as Ewa Lis, open BL-05 → the red message "Xanthan Gum 1,800 % –
   zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %"; open KR-15 → no flag,
   Phenoxyethanol "zatwierdzono z odstępstwem"; in "Słownik składników" set Xanthan Gum's internal
   leave-on limit to 2,0 → BL-05 is compliant on the list and its page.
4. **Effect of a lower limit**: as Ewa Lis, lower Phenoxyethanol's internal leave-on limit to 0,7
   → the confirmation names "KN-07 v2 i KR-15 v1"; cancel.

## Checks

```bash
cd web
npm run lint && npm run typecheck && npm test && npm run build && npm run e2e
```

The end-to-end specs `e2e/formula-limits.spec.ts` (stories 1–3) and `e2e/ingredient.spec.ts`
(story 4) end every state with `checkState`; their baselines come from CI
(`npm run e2e:accept -- <run id>`).
