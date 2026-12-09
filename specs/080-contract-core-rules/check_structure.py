"""Structure check of contract 0.3.0 (T-10), quickstart step 3.

Asserts the acceptance scenarios of US1-US3 that a reader can check in the canon: info.version,
no servers and no root security, the one oauth2 scheme with the nine roles of ADR-0002, each
operation's role (data-model.md "Operations"), the /v1 paths, core's Problem and ProblemError,
401/403 on every operation, 422 on every operation with an input and no 400.

Usage: uv run --no-project --with pyyaml python specs/080-contract-core-rules/check_structure.py contracts/openapi.yaml
"""
import sys, yaml
ROLE = {
 "getCurrentUser":"Formula.Viewer","listFormulas":"Formula.Viewer","createFormula":"Formula.Author","getFormula":"Formula.Viewer",
 "startVariant":"Formula.Author","updateFormulaVersion":"Formula.Author","getComposition":"Formula.Reader","addPhase":"Formula.Author",
 "updatePhase":"Formula.Author","deletePhase":"Formula.Author","addFormulaLine":"Formula.Author","updateFormulaLine":"Formula.Author",
 "deleteFormulaLine":"Formula.Author","moveFormulaLine":"Formula.Author","submitFormulaVersion":"Formula.Author","withdrawFormulaVersion":"Formula.Author",
 "returnFormulaVersion":"Formula.Reviewer","approveFormulaVersion":"Formula.Reviewer","requestDeviation":"Formula.Author","decideDeviation":"Deviation.Decider",
 "takeOverFormulaVersion":"Formula.Author","discardFormulaVersion":"Formula.Author","copyFormulaVersion":"Formula.Author","getFormulaSheet":"Formula.Reader",
 "getInciList":"Formula.Viewer","listRawMaterials":"RawMaterial.Reader","createRawMaterial":"RawMaterial.Editor","getRawMaterial":"RawMaterial.Reader",
 "updateRawMaterial":"RawMaterial.Editor","deleteRawMaterial":"RawMaterial.Editor","setRawMaterialStatus":"RawMaterial.Editor","listIngredients":"Ingredient.Reader",
 "createIngredient":"Ingredient.Editor","getIngredient":"Ingredient.Reader","renameIngredient":"Ingredient.Editor","deleteIngredient":"Ingredient.Editor",
 "listLimitChanges":"Ingredient.Reader","saveLimit":"Ingredient.Editor","deleteLimit":"Ingredient.Editor","verifyLimit":"Ingredient.Editor","previewLimitImpact":"Ingredient.Editor"}
PROBLEM = {"type":"object","required":["type","title","status"],"properties":{"type":{"type":"string"},"title":{"type":"string"},"status":{"type":"integer"},
 "detail":{"type":["string","null"]},"code":{"type":["string","null"]},"errors":{"type":["array","null"],"items":{"$ref":"#/components/schemas/ProblemError"}},
 "trace_id":{"type":["string","null"]}}}
PROBLEM_ERROR = {"type":"object","required":["pointer","code","detail"],"properties":{"pointer":{"type":"string"},"code":{"type":"string"},"detail":{"type":"string"}}}
path = sys.argv[1]
text = open(path).read(); doc = yaml.safe_load(text); errs = []
def e(m): errs.append(m)
if doc["info"]["version"] != "0.3.0": e("info.version is not 0.3.0")
if "servers" in doc: e("servers present")
if "security" in doc: e("root security present")
if "companySignOn" in yaml.safe_dump({k: v for k, v in doc.items() if k != "info"}): e("companySignOn outside the changes table")
ss = doc["components"].get("securitySchemes", {})
if list(ss) != ["oauth2"]: e(f"security schemes {list(ss)}")
else:
    o = ss["oauth2"]
    if o.get("type") != "oauth2" or list(o.get("flows", {})) != ["clientCredentials"]: e("oauth2 scheme shape")
    scopes = o["flows"]["clientCredentials"].get("scopes", {})
    if set(scopes) != set(ROLE.values()): e(f"scopes {sorted(scopes)}")
    if any(not d for d in scopes.values()): e("scope without description")
comp = doc["components"]
if comp["schemas"].get("Problem") != PROBLEM: e("Problem differs from core's")
if comp["schemas"].get("ProblemError") != PROBLEM_ERROR: e("ProblemError differs from core's")
def resolve(r):
    if "$ref" in r:
        return comp["responses"][r["$ref"].split("/")[-1]]
    return r
seen = set()
for p, item in doc["paths"].items():
    if not p.startswith("/v1/"): e(f"{p} not under /v1")
    path_params = bool(item.get("parameters"))
    for m, op in item.items():
        if m == "parameters": continue
        oid = op["operationId"]; seen.add(oid)
        sec = op.get("security")
        if sec != [{"oauth2": [ROLE.get(oid)]}]: e(f"{oid}: security {sec}, expected {ROLE.get(oid)}")
        rs = op["responses"]
        if "400" in rs: e(f"{oid}: lists 400")
        for s in ("401", "403"):
            if s not in rs: e(f"{oid}: lacks {s}")
        takes = path_params or op.get("parameters") or op.get("requestBody")
        if takes and "422" not in rs: e(f"{oid}: lacks 422")
        if not takes and "422" in rs: e(f"{oid}: 422 without input")
        for s, r in rs.items():
            if s[0] in "45":
                c = resolve(r).get("content", {})
                if list(c) != ["application/problem+json"] or c["application/problem+json"]["schema"] != {"$ref": "#/components/schemas/Problem"}:
                    e(f"{oid} {s}: not core's Problem")
if seen != set(ROLE): e(f"operations differ: {sorted(set(ROLE) ^ seen)}")
print("\n".join(errs) if errs else f"OK: {len(seen)} operations")
sys.exit(1 if errs else 0)
