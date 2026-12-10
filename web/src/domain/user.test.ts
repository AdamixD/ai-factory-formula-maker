import { describe, expect, it } from "vitest";
import { GROUPS, groupsOf, hasRole, initialsOf, isMarketingViewer, type Role, ROLES, ROLES_OF_GROUP } from "./user";

// The application roles of the directory groups (FR-20, ADR-0002) and what they allow.

describe("the application roles of each directory group (ADR-0002)", () => {
  const table: Record<Role, string[]> = {
    "Formula.Viewer": [...GROUPS],
    "Formula.Reader": ["technologist", "senior_technologist", "head_of_rd", "regulatory"],
    "Formula.Author": ["technologist", "senior_technologist"],
    "Formula.Reviewer": ["senior_technologist", "head_of_rd"],
    "Deviation.Decider": ["head_of_rd"],
    "RawMaterial.Reader": ["technologist", "senior_technologist", "head_of_rd", "regulatory"],
    "RawMaterial.Editor": ["senior_technologist"],
    "Ingredient.Reader": ["technologist", "senior_technologist", "head_of_rd", "regulatory"],
    "Ingredient.Editor": ["regulatory"],
  };

  for (const role of ROLES) {
    it(`gives ${role} to ${table[role].join(", ")} only`, () => {
      expect(GROUPS.filter((group) => hasRole({ roles: [...ROLES_OF_GROUP[group]] }, role))).toEqual(table[role]);
    });
  }

  it("reads a group back from its roles, and a marketing viewer from the missing Formula.Reader", () => {
    for (const group of GROUPS) expect(groupsOf([...ROLES_OF_GROUP[group]])).toEqual([group]);
    expect(isMarketingViewer({ roles: ["Formula.Viewer"] })).toBe(true);
    expect(isMarketingViewer({ roles: [...ROLES_OF_GROUP.technologist] })).toBe(false);
  });

  it("names every group of a member of several, without the groups a larger one covers", () => {
    const both = [...new Set([...ROLES_OF_GROUP.technologist, ...ROLES_OF_GROUP.regulatory])];
    expect(groupsOf(both)).toEqual(["technologist", "regulatory"]);
    const senior = [...new Set([...ROLES_OF_GROUP.senior_technologist, ...ROLES_OF_GROUP.head_of_rd])];
    expect(groupsOf(senior)).toEqual(["senior_technologist", "head_of_rd"]);
  });
});

describe("initialsOf", () => {
  it("takes the first letters of the last two words that start with a capital", () => {
    expect(initialsOf("Ewa Lis")).toBe("EL");
    expect(initialsOf("Julia Bąk")).toBe("JB");
    expect(initialsOf("dr Piotr Nowicki")).toBe("PN");
  });
});
