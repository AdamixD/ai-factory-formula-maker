# Review record: 082-invariant-vectors

## Round 1 – 2026-12-09 – `21c37f3`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P2 | spec | specs/082-invariant-vectors/tasks.md:43 | AC US2/2 | T017 (each invalid case breaks one condition; every code of FR-001 appears) is ticked, but its outcome is recorded nowhere and quickstart.md step 6 describes only a check by eye. | fixed in `fb472a4` |
| R1-2 | P3 | spec | tests/vectors/formula-total.json:11 | AC US2/1 | Acceptance scenario US2/1 names 99.98 % (`total-missing`) and 100.02 % (`total-excess`), but the vector tests only 99.989 and 100.011. | fixed in `fb472a4` |
| R1-3 | P3 | spec | docs/tech.md:83 | II | FR-007's duty for US-10 to US-14 (test that a 409 refusal carries the vector's code, because gate 3 does not read it) lives only in this spec and the contract's prose, not in `docs/tech.md`. | fixed in `fb472a4` |
| R1-4 | P3 | contract | contracts/openapi.yaml:28 | FR-004 | For the object-level invariants (`line-share`, `limit-form`, `decision-comment`) the contract does not say which field's JSON Pointer carries each code, so US-10 and US-13 could pick different pointers. | fixed in `fb472a4` |
| R1-5 | P3 | contract | contracts/openapi.yaml:4 | – | The 22 stable error codes are a new promise to consumers; the axis's rule reads that as an addition (minor bump), the change bumps the patch. Not breaking either way. | carried: R2-1 |
| R1-6 | P3 | standards | tests/vectors/README.md:18 | – | Core's README example uses the invariant name `share` with other codes than the product's `share.json`, and its stage table says P1 adds a registry entry, which this product moved to T-08; FR-008 keeps the file unchanged, so the fix belongs in core. | carried: R2-2 |

Verdict: pass with remarks

## Round 2 – 2026-12-09 – `fb472a4`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | contract | contracts/openapi.yaml:4 | – | The 22 stable error codes are a new promise to consumers; the axis's rule reads that as an addition (minor bump), the change bumps the patch. Not breaking either way. | open |
| R2-2 | P3 | standards | tests/vectors/README.md:18 | – | Core's README example uses the invariant name `share` with other codes than the product's `share.json`, and its stage table says P1 adds a registry entry, which this product moved to T-08; FR-008 keeps the file unchanged, so the fix belongs in core. | open |

Verdict: pass with remarks
