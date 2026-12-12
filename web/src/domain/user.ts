import { z } from "zod";

// The signed-in user and what they may do (FR-20; ADR-0002; contract CurrentUser, Role, UserRef).
// A user's token carries the application roles of every directory group they belong to; each
// operation needs one role. Rules about who acted (BR-09: whoever edited a version does not approve
// it) stay with the version, not with the roles.

export const ROLES = [
  "Formula.Viewer",
  "Formula.Reader",
  "Formula.Author",
  "Formula.Reviewer",
  "Deviation.Decider",
  "RawMaterial.Reader",
  "RawMaterial.Editor",
  "Ingredient.Reader",
  "Ingredient.Editor",
] as const;
export const RoleSchema = z.enum(ROLES);
export type Role = z.infer<typeof RoleSchema>;

/** A user as a record names them (author, approver; contract UserRef). */
export const UserRefSchema = z.object({ id: z.uuid(), userName: z.string().min(1).max(200) });
export type UserRef = z.infer<typeof UserRefSchema>;

/** The signed-in user with the application roles of their token (contract CurrentUser). */
export const CurrentUserSchema = UserRefSchema.extend({ roles: z.array(RoleSchema).min(1) });
export type CurrentUser = z.infer<typeof CurrentUserSchema>;

/** The five directory groups of the business roles (ADR-0002). */
export const GROUPS = ["technologist", "senior_technologist", "head_of_rd", "regulatory", "marketing_viewer"] as const;
export type Group = (typeof GROUPS)[number];

const READERS: readonly Role[] = ["Formula.Viewer", "Formula.Reader", "RawMaterial.Reader", "Ingredient.Reader"];

/** The application roles IT assigns each directory group (ADR-0002). */
export const ROLES_OF_GROUP: Record<Group, readonly Role[]> = {
  technologist: [...READERS, "Formula.Author"],
  senior_technologist: [...READERS, "Formula.Author", "Formula.Reviewer", "RawMaterial.Editor"],
  head_of_rd: [...READERS, "Formula.Reviewer", "Deviation.Decider"],
  regulatory: [...READERS, "Ingredient.Editor"],
  marketing_viewer: ["Formula.Viewer"],
};

/** The groups whose roles a token carries exactly or together; for a member of one group, that group. */
export function groupsOf(roles: readonly Role[]): Group[] {
  const exact = GROUPS.filter((group) => ROLES_OF_GROUP[group].length === roles.length && ROLES_OF_GROUP[group].every((role) => roles.includes(role)));
  if (exact.length > 0) return exact;
  // A member of several groups: every group whose roles the token holds and no larger such group covers.
  const held = GROUPS.filter((group) => ROLES_OF_GROUP[group].every((role) => roles.includes(role)));
  return held.filter((group) => !held.some((other) => other !== group && ROLES_OF_GROUP[other].length > ROLES_OF_GROUP[group].length && ROLES_OF_GROUP[group].every((role) => ROLES_OF_GROUP[other].includes(role))));
}

/** Whether the user's token carries a role (FR-20). */
export const hasRole = (user: Pick<CurrentUser, "roles"> | null | undefined, role: Role): boolean => Boolean(user?.roles.includes(role));

/** A marketing viewer: the formulas without work in progress, variants or shares (BR-19). */
export const isMarketingViewer = (user: Pick<CurrentUser, "roles"> | null | undefined): boolean => hasRole(user, "Formula.Viewer") && !hasRole(user, "Formula.Reader");

/**
 * A sample person of the prototype's stand-in sign-in (`/api/users`, outside the contract until
 * the prototype signs in with the company account, T-12): a member of one directory group.
 */
export const SamplePersonSchema = UserRefSchema.extend({ group: z.enum(GROUPS) });
export const SamplePersonListSchema = z.array(SamplePersonSchema);
export type SamplePerson = z.infer<typeof SamplePersonSchema>;

/** The System user who made the initial load of the catalogue (FR-03), named so by the backend. */
export const SYSTEM_USER_NAME = "System";

/** Whether a record's change was the initial load: signed by the System user (every change has a signer, contract 0.6.0). */
export const isInitialLoad = (changedBy: UserRef): boolean => changedBy.userName === SYSTEM_USER_NAME;

/** The letters of a person shown when there is no picture: the first letters of the last two words ("dr Piotr Nowicki" → "PN"). */
export function initialsOf(userName: string): string {
  const words = userName.trim().split(/\s+/).filter((word) => /^\p{Lu}/u.test(word));
  return words
    .slice(-2)
    .map((word) => word.charAt(0))
    .join("");
}
