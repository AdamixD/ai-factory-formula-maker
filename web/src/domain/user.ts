import { z } from "zod";

// The people of formula-maker and what each role may do (FR-20; specs/006-walking-skeleton).
// The prototype signs in a sample person; where users and roles come from is decided at P3.

export const ROLES = ["technologist", "senior-technologist", "head-of-rd", "regulatory", "marketing"] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

export const UserSchema = z.object({
  id: z.string().regex(/^u-[a-z0-9-]+$/),
  name: z.string().trim().min(1),
  /** One to three letters shown when there is no picture. */
  initials: z.string().regex(/^\p{Lu}{1,3}$/u),
  role: RoleSchema,
});
export const UserListSchema = z.array(UserSchema);
export type User = z.infer<typeof UserSchema>;

/** A reference to a person in a record (author, approver). */
export const PersonRefSchema = UserSchema.pick({ id: true, name: true });
export type PersonRef = z.infer<typeof PersonRefSchema>;

export const RIGHTS = [
  "formulas.view",
  /** Drafts, submitted versions and their authors; marketing sees only approved versions (FR-21). */
  "formulas.viewWork",
  /** Create formulas and edit the composition of one's own drafts (FR-06, FR-07, FR-08). */
  "formulas.edit",
  "rawMaterials.view",
  "rawMaterials.edit",
  "ingredients.view",
  "ingredients.edit",
  /** Approve or return a submitted version one has not edited (FR-13, BR-09). */
  "formulas.review",
  /** Accept or reject a deviation from an internal limit (FR-15, BR-07). */
  "deviations.decide",
] as const;
export type Right = (typeof RIGHTS)[number];

const RESEARCH: readonly Right[] = ["formulas.view", "formulas.viewWork", "rawMaterials.view", "ingredients.view"];

const RIGHTS_OF: Record<Role, readonly Right[]> = {
  technologist: [...RESEARCH, "formulas.edit"],
  "senior-technologist": [...RESEARCH, "formulas.edit", "rawMaterials.edit", "formulas.review"],
  "head-of-rd": [...RESEARCH, "formulas.review", "deviations.decide"],
  regulatory: [...RESEARCH, "ingredients.edit"],
  marketing: ["formulas.view"],
};

/** Whether a role has a right (FR-20). */
export function can(role: Role, right: Right): boolean {
  return RIGHTS_OF[role].includes(right);
}
