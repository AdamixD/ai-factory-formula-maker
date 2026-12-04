# Quickstart: Parallel variants and the comparison of two variants

Prerequisites: `web/` installed (`npm ci`). Run `npm run dev` in `web/` and sign in with the role
switch.

1. **Variants in the list** – as Anna Kowal open the formula list: KN-07 shows "v3: 2 warianty",
   "Przesłana", "Tomasz Wróbel, Kamil Duda"; the filter "W toku: Szkic" lists KN-07 too.
2. **Start a variant** – as Tomasz Wróbel open KN-07 (it opens with v3 A), choose "Nowy wariant"
   in "Wersje" and confirm: v3 C from v2, history "Utworzony z v2". As Kamil Duda open TN-03 and
   start a variant from v1 A: v1 B.
3. **Compare** – in "Wersje" of KN-07 tick v3 A and v3 B, choose "Porównaj": water, Phenoxyethanol
   and Sensiva SC 50 are "inny udział"; reload the page and see the same comparison; tick v3 C and
   v2: "Brak różnic".
4. **Approve one variant** – as Anna Kowal open KN-07 v3 B, choose "Zatwierdź": the dialog says
   v3 A (szkic) closes; approve. v3 is in force, v2 "Zastąpiona", v3 A "Niewybrany"; as Tomasz
   Wróbel open v3 A and read who approved which variant.

Checks: `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e` in `web/`;
the end-to-end spec is `web/e2e/formula-variants.spec.ts`.
