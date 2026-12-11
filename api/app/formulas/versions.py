"""Version names (US-11 research R4; US-12 builds the formula operations on them).

A version is named by its number, with its variant letter while it is not approved: "v3 A" for a
draft, a submitted, a not selected or a discarded variant, "v3" once approved or superseded, as
prototype v1's `versionName` (`web/src/domain/formula.ts`).
"""

from __future__ import annotations

from app.formulas.schemas import VersionStatus

NAMED_WITHOUT_LETTER = frozenset({VersionStatus.APPROVED, VersionStatus.SUPERSEDED})


def version_name(version_seq_num: int, variant_letter_code: str, version_status_code: str) -> str:
    if version_status_code in NAMED_WITHOUT_LETTER:
        return f"v{version_seq_num}"
    return f"v{version_seq_num} {variant_letter_code}"
