import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import { fieldTexts, refusalText } from "./refusals";

// The words of the API's refusals on the screens (spec 102 FR-003, AC US1/2): a 422 reaches a form
// as its fields, each in the words the screen used before; a 409 as one text.

const problem = (status: number, body: object) => new ApiError(status, "refused", { type: "about:blank", title: "Refused", status, detail: "d", ...body });

describe("fieldTexts", () => {
  it("names each invalid field by its form name, in today's words, and a step's own words first", () => {
    const error = problem(422, {
      errors: [
        { pointer: "/inciName", code: "inci-name-blank", detail: "d" },
        { pointer: "/limit/sourceDesc", code: "limit-source-blank", detail: "d" },
        { pointer: "/lineSharePct", code: "share-format", detail: "d" },
      ],
    });
    expect(fieldTexts(error, { "share-format": "Udział, np. 2,5" })).toEqual({
      inciName: "Podaj nazwę INCI",
      limit: "Podaj źródło limitu, np. CosIng – zał. V",
      lineSharePct: "Udział, np. 2,5",
    });
  });

  it("gives nothing for a 409, a code without words or another error", () => {
    expect(fieldTexts(problem(409, { code: "ingredient-name-taken" }))).toEqual({});
    expect(fieldTexts(problem(422, { errors: [{ pointer: "/x", code: "no-such-code", detail: "d" }] }))).toEqual({});
    expect(fieldTexts(new Error("network"))).toEqual({});
  });
});

describe("refusalText", () => {
  it("words a 409 by its code and a 403 by the step's words", () => {
    expect(refusalText(problem(409, { code: "ingredient-name-taken" }))).toBe("Ten składnik jest już w słowniku");
    expect(refusalText(problem(403, {}), {}, "Nie masz uprawnień.")).toBe("Nie masz uprawnień.");
    expect(refusalText(new Error("network"))).toBeUndefined();
  });
});
