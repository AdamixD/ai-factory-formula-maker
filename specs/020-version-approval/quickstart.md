# Quickstart: Version approval

Prerequisites: `web/` installed (`npm ci`). Run `npm run dev` in `web/` and sign in with the role
switch.

1. **Submit refused, then accepted** – as Tomasz Wróbel open KN-07: "Zatwierdzanie" shows
   "Szkic"; "Prześlij do zatwierdzenia" is refused with the total 99,980 %. Mark the water line
   q.s., submit again: "Przesłana", "Skład" locked.
2. **Deviation** – before submitting (or after), in "Limity składników" choose "Poproś o
   odstępstwo" at Phenoxyethanol with a justification. As dr Piotr Nowicki filter the list by
   "Odstępstwo do decyzji", open KN-07 and accept it.
3. **Approval** – as Anna Kowal open KN-07, choose "Zatwierdź", tick the three warnings and
   approve: v3 "Zatwierdzona", v2 "Zastąpiona", the history lists every step.
4. **Return** – as Anna Kowal open ŻM-04, "Zwróć" with a comment; as Kamil Duda see the comment
   above "Skład". As Magdalena Sowa open ML-09 and see the earlier return.

Checks: `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e` in `web/`;
the end-to-end spec is `web/e2e/formula-approval.spec.ts`.
