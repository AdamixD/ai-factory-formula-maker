"""Structure check of contract 0.3.0 (T-10), quickstart step 3.

Asserts the acceptance scenarios of US1-US3 that a reader can check in the canon:
- US1: info.version, no servers and no root security, the one oauth2 scheme, the /v1 paths,
  core's Problem and ProblemError, 401/403 on every operation, 422 on every operation with an
  input and no 400;
- US2: the nine scopes of ADR-0002 and each operation's role (data-model.md "Operations");
- US3 (with --since): every change from the earlier canon - paths, servers, security, response
  statuses and schemas - is named in the "## Changes from 0.2.0" table of info.description.

Usage:
  uv run --no-project --with pyyaml python specs/080-contract-core-rules/check_structure.py \
      contracts/openapi.yaml [--since <0.2.0 canon>]
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

import yaml

# Each operation's application role (ADR-0002; data-model.md "Operations").
ROLE_OF = {
    "getCurrentUser": "Formula.Viewer",
    "listFormulas": "Formula.Viewer",
    "getFormula": "Formula.Viewer",
    "getInciList": "Formula.Viewer",
    "getComposition": "Formula.Reader",
    "getFormulaSheet": "Formula.Reader",
    "createFormula": "Formula.Author",
    "startVariant": "Formula.Author",
    "updateFormulaVersion": "Formula.Author",
    "addPhase": "Formula.Author",
    "updatePhase": "Formula.Author",
    "deletePhase": "Formula.Author",
    "addFormulaLine": "Formula.Author",
    "updateFormulaLine": "Formula.Author",
    "deleteFormulaLine": "Formula.Author",
    "moveFormulaLine": "Formula.Author",
    "submitFormulaVersion": "Formula.Author",
    "withdrawFormulaVersion": "Formula.Author",
    "requestDeviation": "Formula.Author",
    "takeOverFormulaVersion": "Formula.Author",
    "discardFormulaVersion": "Formula.Author",
    "copyFormulaVersion": "Formula.Author",
    "returnFormulaVersion": "Formula.Reviewer",
    "approveFormulaVersion": "Formula.Reviewer",
    "decideDeviation": "Deviation.Decider",
    "listRawMaterials": "RawMaterial.Reader",
    "getRawMaterial": "RawMaterial.Reader",
    "createRawMaterial": "RawMaterial.Editor",
    "updateRawMaterial": "RawMaterial.Editor",
    "deleteRawMaterial": "RawMaterial.Editor",
    "setRawMaterialStatus": "RawMaterial.Editor",
    "listIngredients": "Ingredient.Reader",
    "getIngredient": "Ingredient.Reader",
    "listLimitChanges": "Ingredient.Reader",
    "createIngredient": "Ingredient.Editor",
    "renameIngredient": "Ingredient.Editor",
    "deleteIngredient": "Ingredient.Editor",
    "saveLimit": "Ingredient.Editor",
    "deleteLimit": "Ingredient.Editor",
    "verifyLimit": "Ingredient.Editor",
    "previewLimitImpact": "Ingredient.Editor",
}

# Core's error schemas, verbatim from the contract rules (Errors).
PROBLEM = {
    "type": "object",
    "required": ["type", "title", "status"],
    "properties": {
        "type": {"type": "string"},
        "title": {"type": "string"},
        "status": {"type": "integer"},
        "detail": {"type": ["string", "null"]},
        "code": {"type": ["string", "null"]},
        "errors": {
            "type": ["array", "null"],
            "items": {"$ref": "#/components/schemas/ProblemError"},
        },
        "trace_id": {"type": ["string", "null"]},
    },
}
PROBLEM_ERROR = {
    "type": "object",
    "required": ["pointer", "code", "detail"],
    "properties": {
        "pointer": {"type": "string"},
        "code": {"type": "string"},
        "detail": {"type": "string"},
    },
}
PROBLEM_REF = {"$ref": "#/components/schemas/Problem"}
METHODS = ("get", "put", "post", "delete", "patch")
CHANGES_HEADING = "## Changes from 0.2.0"


def load(path: str) -> dict[str, Any]:
    with Path(path).open(encoding="utf-8") as handle:
        return yaml.safe_load(handle)


def operations(doc: dict[str, Any]) -> dict[str, tuple[str, dict[str, Any], bool]]:
    """operationId -> (path, operation, takes an input: a path or query parameter or a body)."""
    found = {}
    for path, item in doc["paths"].items():
        for method in METHODS:
            if method in item:
                op = item[method]
                takes = bool(item.get("parameters") or op.get("parameters") or op.get("requestBody"))
                found[op["operationId"]] = (path, op, takes)
    return found


def changes_table(doc: dict[str, Any]) -> str:
    """The text of the "Changes from 0.2.0" section of info.description."""
    description = doc["info"].get("description", "")
    if CHANGES_HEADING not in description:
        return ""
    return description.split(CHANGES_HEADING, 1)[1].split("\n## ", 1)[0]


def where_names(table: str) -> set[str]:
    """The names in the "Where" column (the last cell) of the table's rows, before any dot."""
    names = set()
    for line in table.splitlines():
        cells = [cell.strip() for cell in line.strip().strip("|").split("|")]
        if len(cells) < 3 or set(cells[-1]) <= set("-") or cells[-1] == "Where":
            continue
        for item in cells[-1].replace(";", ",").split(","):
            names.add(item.strip().split(".", 1)[0].split(" ", 1)[0])
    return names


def without_changes_table(doc: dict[str, Any]) -> str:
    """The whole document as text, with the changes table cut out of info.description."""
    trimmed = dict(doc)
    info = dict(doc["info"])
    info["description"] = info.get("description", "").replace(changes_table(doc), "")
    trimmed["info"] = info
    return yaml.safe_dump(trimmed)


def check_structure(doc: dict[str, Any]) -> list[str]:
    errors = []
    if doc["info"]["version"] != "0.3.0":
        errors.append("info.version is not 0.3.0")
    if "servers" in doc:
        errors.append("servers present")
    if "security" in doc:
        errors.append("root security present")
    if "companySignOn" in without_changes_table(doc):
        errors.append("companySignOn outside the changes table")

    schemes = doc["components"].get("securitySchemes", {})
    if list(schemes) != ["oauth2"]:
        errors.append(f"security schemes {list(schemes)}")
    else:
        scheme = schemes["oauth2"]
        if scheme.get("type") != "oauth2" or list(scheme.get("flows", {})) != ["clientCredentials"]:
            errors.append("oauth2 scheme is not one client credentials flow")
        scopes = scheme["flows"]["clientCredentials"].get("scopes", {})
        if set(scopes) != set(ROLE_OF.values()):
            errors.append(f"scopes {sorted(scopes)}")
        if not all(scopes.values()):
            errors.append("a scope has no description")

    schemas = doc["components"]["schemas"]
    if schemas.get("Problem") != PROBLEM:
        errors.append("Problem differs from core's")
    if schemas.get("ProblemError") != PROBLEM_ERROR:
        errors.append("ProblemError differs from core's")

    shared = doc["components"]["responses"]
    found = operations(doc)
    if set(found) != set(ROLE_OF):
        errors.append(f"operations differ: {sorted(set(ROLE_OF) ^ set(found))}")
    for op_id, (path, op, takes) in found.items():
        if not path.startswith("/v1/"):
            errors.append(f"{path} not under /v1")
        if op.get("security") != [{"oauth2": [ROLE_OF.get(op_id)]}]:
            errors.append(f"{op_id}: security {op.get('security')}, expected {ROLE_OF.get(op_id)}")
        responses = op["responses"]
        if "400" in responses:
            errors.append(f"{op_id}: lists 400")
        for status in ("401", "403"):
            if status not in responses:
                errors.append(f"{op_id}: lacks {status}")
        if takes != ("422" in responses):
            errors.append(f"{op_id}: 422 {'missing' if takes else 'without an input'}")
        for status, response in responses.items():
            if status[0] not in "45":
                continue
            if "$ref" in response:
                response = shared[response["$ref"].rsplit("/", 1)[1]]
            content = response.get("content", {})
            if list(content) != ["application/problem+json"] or content["application/problem+json"]["schema"] != PROBLEM_REF:
                errors.append(f"{op_id} {status}: not core's Problem")
    return errors


def strip_descriptions(node: Any) -> Any:
    if isinstance(node, dict):
        return {k: strip_descriptions(v) for k, v in node.items() if k not in ("description", "summary")}
    if isinstance(node, list):
        return [strip_descriptions(v) for v in node]
    return node


def check_changes_table(doc: dict[str, Any], old: dict[str, Any]) -> list[str]:
    """Every change since the earlier canon is named in the changes table (US3/1, SC-004)."""
    table = changes_table(doc)
    if not table:
        return [f"no '{CHANGES_HEADING}' section in info.description"]
    errors = []

    def named(term: str, what: str) -> None:
        if term not in table:
            errors.append(f"{what}: the table does not name {term!r}")

    if old.get("servers") != doc.get("servers"):
        named("servers", "servers")
    old_paths = [p for p in old["paths"]]
    if old_paths != [p.removeprefix("/v1") for p in doc["paths"]]:
        errors.append("paths changed beyond the /v1 prefix")
    if list(old["paths"]) != list(doc["paths"]):
        named("/v1", "every path")
    old_schemes = old["components"].get("securitySchemes", {})
    new_schemes = doc["components"].get("securitySchemes", {})
    for name in set(old_schemes) ^ set(new_schemes):
        named(name, f"security scheme {name}")
    if old.get("security") != doc.get("security"):
        named("root `security`", "root security")

    old_ops, new_ops = operations(old), operations(doc)
    statuses_gone: set[str] = set()
    statuses_new: dict[str, list[str]] = {}
    for op_id, (_, op, _) in new_ops.items():
        before = set(old_ops[op_id][1]["responses"])
        after = set(op["responses"])
        statuses_gone |= before - after
        for status in after - before:
            statuses_new.setdefault(status, []).append(op_id)
        if op.get("security") != old_ops[op_id][1].get("security"):
            named("on each operation", "operation security")
    for status in statuses_gone:
        named(f'`"{status}"`', f"status {status} removed")
    where = where_names(table)
    for status, op_ids in statuses_new.items():
        named(f'`"{status}"`', f"status {status} added")
        for op_id in op_ids:
            # 422 is added to every operation with an input; the table says so in one row.
            if status != "422" and op_id not in where:
                errors.append(f"{status} added to {op_id}, which the Where column does not name")

    old_schemas = strip_descriptions(old["components"]["schemas"])
    new_schemas = strip_descriptions(doc["components"]["schemas"])
    for name in sorted(set(old_schemas) | set(new_schemas)):
        if old_schemas.get(name) != new_schemas.get(name) and name not in where:
            errors.append(f"schema {name} changed, but the Where column does not name it")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("canon")
    parser.add_argument("--since", help="the earlier canon, to check the changes table against")
    args = parser.parse_args()
    doc = load(args.canon)
    errors = check_structure(doc)
    if args.since:
        errors += check_changes_table(doc, load(args.since))
    if errors:
        print("\n".join(errors))
        return 1
    print(f"OK: {len(operations(doc))} operations" + (", changes table complete" if args.since else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
