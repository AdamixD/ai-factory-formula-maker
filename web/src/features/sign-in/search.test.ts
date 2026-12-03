import { describe, expect, it } from "vitest";
import { signInSearch } from "./search";

// After sign-in only a page of this application opens (spec Edge Cases), never another site.
describe("signInSearch", () => {
  const redirect = (value: unknown) => signInSearch.schema.parse({ redirect: value }).redirect;

  it("keeps a path of the application", () => {
    expect(redirect("/formulas/KN-07")).toBe("/formulas/KN-07");
  });

  it.each(["//evil.example", "/\\evil.example", "https://evil.example", "formulas", "/sign-in?redirect=/x", "/a b", "/".padEnd(501, "a")])(
    "drops %s",
    (value) => {
      expect(redirect(value)).toBe("");
    },
  );
});
