import { HttpResponse, http } from "msw";
import { type Formula, summaryOf, visibleVersions } from "@/domain/formula";
import { can } from "@/domain/user";
import { seedFormulas } from "../data/formulas";
import { scenarioResponse } from "../scenario";
import { sessionUser, unauthorised } from "./session";

// Formulas of the prototype (FR-05, FR-21). The mock filters by the signed-in role as a real
// API would: marketing receives only formulas with an approved version, without the work in
// progress and its authors.
let formulas: Formula[] = seedFormulas();

export function resetFormulas(): void {
  formulas = seedFormulas();
}

export const formulaHandlers = [
  http.get("/api/formulas", async () => {
    const scenario = await scenarioResponse("formulas", []);
    if (scenario) return scenario;
    const user = sessionUser();
    if (!user) return unauthorised();
    const withWork = can(user.role, "formulas.viewWork");
    const rows = formulas.map((formula) => summaryOf(formula, { withWork })).filter((row) => withWork || row.current !== null);
    return HttpResponse.json(rows);
  }),
  http.get("/api/formulas/:number", async ({ params }) => {
    const scenario = await scenarioResponse("formula", {});
    if (scenario) return scenario;
    const user = sessionUser();
    if (!user) return unauthorised();
    const withWork = can(user.role, "formulas.viewWork");
    const formula = formulas.find((f) => f.number === params.number);
    const versions = formula ? visibleVersions(formula, { withWork }) : [];
    if (!formula || versions.length === 0) return HttpResponse.json({ message: "No such formula" }, { status: 404 });
    return HttpResponse.json({ ...formula, versions });
  }),
];
