# Source materials

Documents from outside the team (product owner, customers, suppliers) kept as
evidence. The `af-intake` skill archives them; nobody edits this register or the
files by hand.

- One directory per source and version: `SRC-NN-<slug>/vN/original.<ext>` (the
  bytes as received) and, for readable formats, `content.md`.
- **Language exception**: originals and `content.md` stay in the original's
  language (Polish, English or mixed). Everything derived from them – requirements,
  glossary, specs, code – is in English and cites `SRC-NN@vN §<section>`.
- A new version is a new row `vN+1` with `Supersedes`; the previous row becomes
  `superseded`. `withdrawn` marks a source that no longer applies.
- `incoming/` is a drop folder for files that could not be copied from the chat;
  it is git-ignored.
- CI (`Sources`) checks every hash, that every file is registered, that every
  cited `SRC-NN@vN` exists and that no file exceeds 25 MB.

| ID | Version | Title | File | Lang | SHA-256 | Status | Supersedes | Received |
|---|---|---|---|---|---|---|---|---|
| SRC-01 | v1 | Brief produktu: Kreator receptur | SRC-01-product-brief/v1/original.docx | pl | 9dcb17b08a37aa4bcba2cf8b683de59b89f46c656ceb54f4de898dc5f27aee95 | superseded | – | 2026-12-03 |
| SRC-02 | v1 | Procedura tworzenia receptur | SRC-02-formulation-procedure/v1/original.pdf | pl | 929fdcad1d6d808e5d9911f477e9da97015dd45b28790b4dd6bfdac5f5d08763 | current | – | 2026-12-03 |
| SRC-03 | v1 | Surowce i limity | SRC-03-raw-materials-and-limits/v1/original.xlsx | pl | 785374f1991cedf571a1a8ffde734f312a64ea7726740502f302318f17aca420 | current | – | 2026-12-03 |
| SRC-04 | v1 | Notatki ze spotkania R&D – 2026-11-24 | SRC-04-rd-meeting-notes/v1/original.md | pl | 8918954c01c3385701bee11524c370dcefd4d2a6078a7f55c751a7dcf2c30ce9 | current | – | 2026-12-03 |
| SRC-05 | v1 | Technical Data Sheet – PHENOXETOL-P | SRC-05-tds-phenoxyethanol/v1/original.pdf | en | fb797f9d77d1698c267fbf2f4f6de459a511e1b8379a47fd4be4a9f9024b50f2 | current | – | 2026-12-03 |
| SRC-06 | v1 | KN-07 Krem nawilżający 50 ml – wersja 3 (TW, 14.10) | SRC-06-kn-07-formula-screenshot/v1/original.png | pl | 9333dff0149214db16b3bd249a364875f2704ef328af994f864ad7b1625c6841 | current | – | 2026-12-03 |
| SRC-01 | v2 | Brief produktu: Kreator receptur | SRC-01-product-brief/v2/original.docx | pl | 6161c0ce3d22840ac635d02ba32aa9798a9f968c125410c6cbab184741093285 | current | SRC-01@v1 | 2026-12-04 |
