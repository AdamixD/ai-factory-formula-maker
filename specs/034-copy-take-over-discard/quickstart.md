# Quickstart: Copy a formula, take over and discard a draft

Run the prototype in `web/` (`npm run dev`, port 5173) and sign in as the named person. Data are
in memory: reload to start again.

1. **Take over** – Kamil Duda opens KN-07, chooses v3 A (Tomasz Wróbel's draft) in "Wersje":
   "Zatwierdzanie" offers "Przejmij wariant"; after confirming, the author is Kamil Duda and
   "Historia" ends with "Przejęty" ("poprzedni autor: Tomasz Wróbel"). Tomasz Wróbel no longer
   sees "Prześlij do zatwierdzenia" on v3 A.
2. **Discard a variant** – Tomasz Wróbel opens KN-07, "Nowy wariant" → v3 C, then "Odrzuć
   wariant" → confirm: the page shows v3 A; "Wersje" lists "v3 C" with "Odrzucony" and
   "odrzucenie: Tomasz Wróbel, 15 gru 2026"; "Nowy wariant" now offers v3 D.
3. **Discard a formula** – Kamil Duda opens TN-03 (v1 A only), "Odrzuć wariant": the dialog
   warns that TN-03 leaves the list for good; after confirming, the list opens without TN-03.
   "Nowa receptura" with the number TN-03 is refused at the number field.
4. **Copy** – Tomasz Wróbel opens KN-07 v3 B, "Kopiuj recepturę", number KN-20: KN-20 opens with
   v1 A (his draft), the composition of KN-07 v3 B and "Skopiowana – z KN-07 v3 B" in "Historia".
5. **Rights** – Ewa Lis (regulatory), dr Piotr Nowicki (head of R&D) and Julia Bąk (marketing)
   see none of these actions.

Checks: `npm run lint && npm run typecheck && npm test && npm run build` and
`npm run e2e -- formula-drafts.spec.ts` in `web/`.
