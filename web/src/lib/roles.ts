import type { Role } from "@/domain/user";

// Polish names of the roles, in the department's language (US-01 grilling, NFR-01).
export const ROLE_LABEL: Record<Role, string> = {
  technologist: "Technolog",
  "senior-technologist": "Senior technolog",
  "head-of-rd": "Kierownik R&D",
  regulatory: "Regulatory",
  marketing: "Marketing",
};
