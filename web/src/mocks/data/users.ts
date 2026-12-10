import { type CurrentUser, ROLES_OF_GROUP, type SamplePerson, SamplePersonListSchema, SYSTEM_USER_NAME, type UserRef } from "@/domain/user";
import { PERSON_IDS } from "./ids";

// The sample people of the prototype (fictitious, ADR-0046 of ai-factory-core). Tomasz Wróbel,
// Anna Kowal, Ewa Lis and dr Piotr Nowicki are named in SRC-04@v1 and SRC-02@v1; Kamil Duda,
// Magdalena Sowa and Julia Bąk were added in the feature grilling of US-01 (2026-12-03). Each is a
// member of one directory group, whose application roles their token carries (ADR-0002).
export const USERS: readonly SamplePerson[] = SamplePersonListSchema.parse([
  { id: PERSON_IDS.tomasz, userName: "Tomasz Wróbel", group: "technologist" },
  { id: PERSON_IDS.kamil, userName: "Kamil Duda", group: "technologist" },
  { id: PERSON_IDS.anna, userName: "Anna Kowal", group: "senior_technologist" },
  { id: PERSON_IDS.magdalena, userName: "Magdalena Sowa", group: "senior_technologist" },
  { id: PERSON_IDS.piotr, userName: "dr Piotr Nowicki", group: "head_of_rd" },
  { id: PERSON_IDS.ewa, userName: "Ewa Lis", group: "regulatory" },
  { id: PERSON_IDS.julia, userName: "Julia Bąk", group: "marketing_viewer" },
]);

/** The System user of the initial load of the catalogue (FR-03). */
export const SYSTEM: UserRef = { id: PERSON_IDS.system, userName: SYSTEM_USER_NAME };

export function userById(id: string): SamplePerson | undefined {
  return USERS.find((user) => user.id === id);
}

/** A sample person as the API answers "who am I": with the application roles of their group (contract CurrentUser). */
export function currentUserOf(person: SamplePerson): CurrentUser {
  return { id: person.id, userName: person.userName, roles: [...ROLES_OF_GROUP[person.group]] };
}

/** A person as a record names them (author, approver; contract UserRef). */
export function ref(id: string): UserRef {
  const user = userById(id);
  if (!user) throw new Error(`Unknown sample person ${id}`);
  return { id: user.id, userName: user.userName };
}
