# Glossary – formula-maker

The language of the product. Meanings are English; the Source terms column traces
each term to the words the source materials use (`docs/sources/README.md`).

| Term | Meaning | Source terms |
|---|---|---|
| application role | A right to one kind of operation of formula-maker, named `<Object>.<Role>` (for example `Formula.Author`), that a user's sign-in token carries; IT assigns each directory group of a role (technologist, senior technologist, head of R&D, regulatory, marketing viewer) the application roles of its rights, and every operation requires exactly one (ADR-0002). | – |
| applied limit | The effective limit of an ingredient recorded with a formula version when it is approved. | – |
| approval | The decision of a reviewer that a submitted formula version may go to a pilot batch; it makes the version read-only. | zatwierdzenie (SRC-02@v1), zatwierdza (SRC-01@v1) |
| author | The technologist responsible for a draft formula version; changes when another technologist takes the draft over. | autor (SRC-01@v1), autorem (SRC-02@v1) |
| batch | A production quantity of a product of a given mass; a pilot batch is typically 5 kg, a production batch 250–500 kg. | szarża (SRC-02@v1), partia (SRC-01@v1), szarża pilotażowa, szarża produkcyjna (SRC-04@v1) |
| batch cost | Withdrawn (CR-002): costing is done in ERP. Was the cost of the raw materials of a batch, from the catalogue prices in PLN/kg. | koszt partii (SRC-01@v1, removed in SRC-01@v2 §4.6), koszt (SRC-06@v1) |
| batch scaling | Computing each formula line's mass for a batch size from its share, rounded to 0.1 g up to 10 kg and to 1 g above. | skalowanie partii (SRC-01@v1), skalowanie do szarży (SRC-02@v1) |
| compliance flag | The mark on an approved formula version that exceeds a limit changed after its approval. | – |
| composition | The ingredients a raw material consists of, each with its composition share. | mieszanina (SRC-02@v1), skład alergenów (SRC-04@v1) |
| composition share | The mass fraction of one ingredient in a raw material, in %. | – |
| deviation | Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit. | odstępstwo (SRC-02@v1) |
| discarded variant | A draft variant its author discarded: its composition and deviation requests are deleted, it stays on record with who discarded it and when, and its letter is never reused; a formula whose only version was discarded is discarded too: its record stays with its number, which stays reserved. | – |
| draft | A formula version its author can still edit. | – |
| effective limit | The lower of an ingredient's legal and internal limit for a product type; the one the check applies. | – |
| expired deviation request | A deviation request that was still waiting for a decision when its variant became not selected; it is never decided. Not the same as a lapsed deviation, which was accepted and lapsed when the ingredient's total rose or the version's product type changed. | – |
| formula | A product's quantitative composition in % w/w, identified by its number and name, with its versions. | receptura (SRC-01@v1), receptura (SRC-02@v1), recipe (SRC-04@v1) |
| formula composition | The phases of one formula version with their formula lines and shares, shown as "Skład"; not to be confused with the composition of a raw material. | – |
| formula line | One raw material in one phase of a formula version, with its share. | składnik (SRC-01@v1) |
| formula number | The identifier a technologist gives a formula, such as KN-07; unique and never changed. | numer receptury (SRC-02@v1) |
| formula sheet | The printable card of an approved formula version for a batch size, produced by report-service. | karta receptury (SRC-01@v1), karta receptury (SRC-02@v1) |
| formula version | One numbered state of a formula (v1, v2, ...) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own. | wersja (SRC-01@v1), wersja (SRC-02@v1) |
| fragrance allergen | A substance in a fragrance composition that must be declared on the label above a threshold (0.001 % leave-on, 0.01 % rinse-off). | alergeny zapachowe (SRC-04@v1) |
| head of R&D | The person who decides on deviations from internal limits and may also review. | Kierownik R&D (SRC-02@v1) |
| INCI ingredient | Use *ingredient*. | – |
| ingredient | A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it. | INCI (SRC-01@v1), nazwa INCI (SRC-02@v1) |
| ingredient total | The sum of one ingredient's shares over all lines of a formula version (all phases and raw materials, a q.s. line with its computed share); the limit check, the deviations and the marketing INCI list use it. | – |
| internal limit | The company's maximum concentration of an ingredient, applied when lower than the legal limit. | limit wewnętrzny (SRC-02@v1), wewnętrzny (SRC-03@v1) |
| leave-on | A product that stays on the skin; one of the two product types. | leave-on (SRC-02@v1) |
| legal limit | The maximum concentration of an ingredient set by Regulation (EC) No 1223/2009, Annexes III and V, or by a binding industry standard such as IFRA; no deviation is possible. | limit prawny (SRC-02@v1), CosIng – zał. V (SRC-03@v1), wg IFRA (SRC-03@v1) |
| limit | The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then). | limit stężenia (SRC-01@v1), limity (SRC-03@v1), maximum concentration (SRC-05@v1) |
| limit change | One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change. | – |
| marketing viewer | A user who sees only approved versions as an INCI list without shares. | viewer, marketing (SRC-01@v1) |
| missing limit | The state of an ingredient that has neither a legal nor an internal limit for a product type; nobody has assessed it yet. | – |
| not restricted | A limit recording that the ingredient has no maximum concentration for a product type; it raises no warning. | – |
| not selected | The final state of a variant that was not approved because another variant of the same version was; read-only and kept in history. | pozostałe warianty zostają w historii (SRC-01@v2) |
| phase | A group of raw materials prepared together, labelled A-E in order, with a description such as aqueous, oil or cool-down. | faza (SRC-01@v1), faza (SRC-02@v1) |
| price | Withdrawn (CR-002): the product keeps no raw material prices. Was a raw material's price in PLN/kg with the date it was last updated. | cena (SRC-01@v1, removed in SRC-01@v2 §4.6), cena PLN/kg (SRC-03@v1) |
| product type | Whether the product of a formula version is leave-on or rinse-off; it selects the limits. | – |
| q.s. | A water line whose share the system sets to make the formula total 100 %. | q.s. (SRC-02@v1) |
| raw material | A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients. | surowiec (SRC-01@v1), surowiec (SRC-02@v1) |
| regulatory | The role that keeps the ingredient dictionary and its limits, sees full compositions and exports formula sheets. | dział regulacyjny (SRC-01@v1), regulatory (SRC-04@v1) |
| report-service | The company's shared product that generates reports such as the formula sheet. | wspólny serwis raportów (SRC-01@v1) |
| reserved formula number | The number of a discarded formula, kept with who discarded it and when and with the formula's record (its versions and their history); no new formula or copy may take it. | – |
| reviewer | A user with the right to approve or return a submitted formula version: a senior technologist or the head of R&D. | recenzent (SRC-01@v1) |
| rinse-off | A product that is washed off; one of the two product types. | rinse-off (SRC-02@v1) |
| senior technologist | A technologist who may also review and maintain raw materials. | senior technolog (SRC-01@v1) |
| share | The mass fraction of a formula line in the product, in % w/w with 3 decimals. | udział % w/w (SRC-01@v1), udział (SRC-02@v1) |
| submission | Handing a draft formula version over for approval; locks it for editing. | przekazanie do zatwierdzenia (SRC-02@v1) |
| superseded version | A formula version that was approved and then replaced by a later approval (lifecycle state `superseded`); it stays read-only, has a formula sheet that says it is no longer in force, and marketing still sees it. With the version in force it makes up the "approved versions" of BR-19 and BR-20. | – |
| take over | Another technologist becoming the author of a draft variant; the previous author stays among its editors. | – |
| technologist | An R&D user who creates and edits formulas and scales batches. | technolog (SRC-01@v1) |
| to verify | The state of an ingredient that waits for regulatory: a product type with a missing limit, or a limit without a verification date. | – |
| total | The sum of the shares of all lines of a formula version; must be 100.00 % ±0.01 %. Not the ingredient total. | suma (SRC-01@v1), reguła sumy (SRC-02@v1), SUMA (SRC-06@v1) |
| user | A person who signs in to formula-maker with their company account and one or more roles granted in the company user directory: technologist, senior technologist, head of R&D, regulatory, marketing viewer; with several roles they have every right of each. | użytkownicy (SRC-01@v1) |
| user account | The record formula-maker keeps of a user of the company user directory: the directory's identifier (the subject of their sign-in) and the latest name, so that records name who acted after the person leaves; the roles stay in the directory. The System user is the account that signs the changes no person makes, such as the initial load of the catalogue and limits. | – |
| variant | A formula version of the next version number of a formula, worked on in parallel with others and labelled with a letter after the number (v3 A, v3 B); it stays a draft or submitted until a reviewer approves it, when it becomes the approved version, or approves another variant, when it becomes not selected; while it is a draft its author may also discard it. | wariant, warianty równoległe (SRC-01@v2) |
| variant comparison | Two versions or variants of a formula shown side by side by phase with their totals, with raw materials present in only one, different shares, different phases and a different total marked. | porównuje warianty obok siebie (SRC-01@v2) |
| version event | One recorded step in the life of a formula version - its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard - with who did it and when. | – |
| version in force | The one formula version of a formula in the lifecycle state `approved`: the latest approval, not yet superseded. | – |
| warning acknowledgement | The approver's record of having checked an ingredient that has a missing limit or a text condition for the product type. | – |
