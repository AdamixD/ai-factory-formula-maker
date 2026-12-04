import { describe, expect, it } from "vitest";
import { can, ROLES, type Right, UserSchema } from "./user";

describe("rights per role (FR-20)", () => {
  const table: Record<Right, string[]> = {
    "formulas.view": [...ROLES],
    "formulas.viewWork": ["technologist", "senior-technologist", "head-of-rd", "regulatory"],
    "formulas.edit": ["technologist", "senior-technologist"],
    "rawMaterials.view": ["technologist", "senior-technologist", "head-of-rd", "regulatory"],
    "rawMaterials.edit": ["senior-technologist"],
    "ingredients.view": ["technologist", "senior-technologist", "head-of-rd", "regulatory"],
    "ingredients.edit": ["regulatory"],
    "formulas.review": ["senior-technologist", "head-of-rd"],
    "deviations.decide": ["head-of-rd"],
  };

  for (const [right, roles] of Object.entries(table) as Array<[Right, string[]]>) {
    it(`gives ${right} to ${roles.join(", ")} only`, () => {
      expect(ROLES.filter((role) => can(role, right))).toEqual(roles);
    });
  }
});

describe("UserSchema", () => {
  it("accepts a person with Polish initials and refuses an unknown role", () => {
    expect(UserSchema.parse({ id: "u-ewa-lis", name: "Ewa Lis", initials: "EL", role: "regulatory" }).name).toBe("Ewa Lis");
    expect(UserSchema.parse({ id: "u-julia-bak", name: "Julia Bąk", initials: "JB", role: "marketing" }).initials).toBe("JB");
    expect(UserSchema.safeParse({ id: "u-x", name: "X", initials: "X", role: "viewer" }).success).toBe(false);
  });
});
