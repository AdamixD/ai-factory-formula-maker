# Quickstart: Formula sheet preview and marketing view

Run the prototype in `web/` (`npm run dev`, port 5173) and sign in as the named person. Data are
in memory: reload to start again.

1. **Sheet** – Anna Kowal opens KN-07, chooses v2 in "Wersje", "250 kg" in "Partia", then
   "Karta receptury": the sheet of KN-07 v2 for 250 kg with phases A–C, INCI, % w/w and masses in
   kg, "Zatwierdzenie: Anna Kowal, 10 lip 2026" and "Podpis". Changing "Wielkość partii" changes
   the masses; "Drukuj" opens the print, which holds only the sheet.
2. **Superseded** – on KN-07 v1 the sheet's header says "Wersja nieobowiązująca – zastąpiona przez
   v2 10 lip 2026".
3. **Deviation** – the sheet of KR-15 v1 lists "Zaakceptowane odstępstwo: Phenoxyethanol 0,950 %
   (dr Piotr Nowicki, 18 wrz 2026)".
4. **No sheet** – on KN-07 v3 A "Partia" says "Kartę receptury można przygotować tylko dla
   zatwierdzonej wersji"; the address `/formulas/KN-07/sheet?version=v3A` says the same.
5. **Marketing** – Julia Bąk opens KN-07: "Skład INCI" lists "Aqua, Caprylic/Capric Triglyceride,
   Glycerin, …"; "Kopiuj" confirms the copy; choosing v1 shows "Wersja nieobowiązująca". The
   sheet's address shows "Brak dostępu".

Checks: `npm run lint && npm run typecheck && npm test && npm run build` and
`npm run e2e -- formula-sheet.spec.ts` in `web/`.
