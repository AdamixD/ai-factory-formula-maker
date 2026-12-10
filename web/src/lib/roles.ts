import { type Group, groupsOf, type Role } from "@/domain/user";

// Polish names of the business roles, the directory groups whose application roles a user's token
// carries (ADR-0002), in the department's language (US-01 grilling, NFR-01).
export const GROUP_LABEL: Record<Group, string> = {
  technologist: "Technolog",
  senior_technologist: "Senior technolog",
  head_of_rd: "Kierownik R&D",
  regulatory: "Regulatory",
  marketing_viewer: "Marketing",
};

/** The business role of a signed-in user by the application roles of their token: "Technolog". */
export const roleLabelOf = (roles: readonly Role[]): string => groupsOf(roles).map((group) => GROUP_LABEL[group]).join(", ");
