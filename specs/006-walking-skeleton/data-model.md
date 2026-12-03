# Data model – 006 walking skeleton (prototype schemas)

Zod schemas in `web/src/domain/`; field names are GLOSSARY terms. They are the mocks' shape,
not a contract (P1); `af-derive-model` derives the logical model from them at P3.

## User (`domain/user.ts`)
| Field | Type | Rule |
|---|---|---|
| id | string | `u-<slug>` |
| name | string | as shown ("dr Piotr Nowicki") |
| initials | string | 1–3 letters |
| role | `technologist` \| `senior-technologist` \| `head-of-rd` \| `regulatory` \| `marketing` | one role per person (FR-20) |

Rights per role (`can(role, right)`):

| Right | technologist | senior-technologist | head-of-rd | regulatory | marketing |
|---|---|---|---|---|---|
| formulas.view | ✓ | ✓ | ✓ | ✓ | ✓ |
| formulas.viewWork (drafts, submitted, authors) | ✓ | ✓ | ✓ | ✓ | – |
| rawMaterials.view | ✓ | ✓ | ✓ | ✓ | – |
| rawMaterials.edit | – | ✓ | – | – | – |
| ingredients.view | ✓ | ✓ | ✓ | ✓ | – |
| ingredients.edit | – | – | – | ✓ | – |

Sample people: Tomasz Wróbel (technologist), Kamil Duda (technologist), Anna Kowal
(senior-technologist), Magdalena Sowa (senior-technologist), dr Piotr Nowicki (head-of-rd),
Ewa Lis (regulatory), Julia Bąk (marketing).

## Formula (`domain/formula.ts`)
| Field | Type | Rule |
|---|---|---|
| number | string | unique, e.g. `KN-07` (BR-12) |
| name | string | |
| productType | `leave-on` \| `rinse-off` | |
| versions | FormulaVersion[] | newest first |

## FormulaVersion
| Field | Type | Rule |
|---|---|---|
| version | integer ≥ 1 | |
| state | `draft` \| `submitted` \| `approved` \| `superseded` | lifecycle of docs/domain-model.md |
| author | PersonRef `{ id, name }` | |
| createdAt | ISO date | |
| changedAt | ISO date | last change of the version |
| approver | PersonRef \| null | set for approved and superseded |
| approvedAt | ISO date \| null | set for approved and superseded |
| deviationAccepted | boolean | approved with an accepted deviation (FR-15; data in US-01) |
| notCompliant | boolean | compliance flag (FR-25; data in US-01, computed from US-04) |

At most one version is `draft` or `submitted`, at most one `approved` (BR-10).

## FormulaSummary (list row, `GET /api/formulas`)
| Field | Type | Rule |
|---|---|---|
| number, name, productType | as Formula | |
| current | `{ version, approvedAt, notCompliant }` \| null | the approved version |
| inProgress | `{ version, state: draft \| submitted }` \| null | null for marketing |
| author | string \| null | author of `inProgress`, else of `current`; null for marketing |
| changedAt | ISO date \| null | `inProgress.changedAt`, else `current.approvedAt` |

Derived in the list (client): `currentStatus` = `not-compliant` \| `compliant` \| `none`;
`inProgressStatus` = `draft` \| `submitted` \| `none`.

## Mock resources
| Method and path | Answer |
|---|---|
| GET /api/users | the seven sample people |
| POST /api/session `{ userId }` | 200 the person; 400 unknown id |
| GET /api/me | 200 the person; 401 without a session |
| DELETE /api/session | 204 |
| GET /api/formulas | 200 summaries for the signed-in role (marketing: only formulas with an approved version, without `inProgress`, `author`); 401 without a session |
| GET /api/formulas/:number | 200 the formula (marketing: approved and superseded versions only); 404 unknown or invisible |

## Sample formulas
| Number | Name | Type | Versions (newest first) |
|---|---|---|---|
| BL-05 | Balsam do ciała | leave-on | v1 approved 2026-05-20 (author Kamil Duda, approver Anna Kowal), notCompliant |
| KN-07 | Krem nawilżający 50 ml | leave-on | v3 draft (Tomasz Wróbel, created 2026-10-14); v2 approved 2026-07-10 (Tomasz Wróbel, approver Anna Kowal); v1 superseded (Tomasz Wróbel, approved 2026-03-18 by Anna Kowal) |
| KR-15 | Krem na noc | leave-on | v1 approved 2026-09-24 (Tomasz Wróbel, approver Magdalena Sowa), deviationAccepted |
| ML-09 | Mleczko do demakijażu | rinse-off | v2 draft (Magdalena Sowa, 2026-11-26); v1 approved 2026-04-08 (Magdalena Sowa, approver Anna Kowal) |
| SR-11 | Serum z niacynamidem | leave-on | v1 approved 2026-10-02 (Anna Kowal, approver Magdalena Sowa) |
| SZ-02 | Szampon micelarny | rinse-off | v1 approved 2026-06-12 (Kamil Duda, approver Magdalena Sowa) |
| TN-03 | Tonik złuszczający | leave-on | v1 draft (Kamil Duda, 2026-11-30) |
| ŻM-04 | Żel myjący do twarzy | rinse-off | v2 submitted (Kamil Duda, 2026-11-28); v1 approved 2026-02-11 (Kamil Duda, approver Anna Kowal) |
