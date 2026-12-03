import { type User, UserListSchema } from "@/domain/user";

// The sample people of the prototype (fictitious, ADR-0046 of ai-factory-core). Tomasz Wróbel,
// Anna Kowal, Ewa Lis and dr Piotr Nowicki are named in SRC-04@v1 and SRC-02@v1; Kamil Duda,
// Magdalena Sowa and Julia Bąk were added in the feature grilling of US-01 (2026-12-03).
export const USERS: readonly User[] = UserListSchema.parse([
  { id: "u-tomasz-wrobel", name: "Tomasz Wróbel", initials: "TW", role: "technologist" },
  { id: "u-kamil-duda", name: "Kamil Duda", initials: "KD", role: "technologist" },
  { id: "u-anna-kowal", name: "Anna Kowal", initials: "AK", role: "senior-technologist" },
  { id: "u-magdalena-sowa", name: "Magdalena Sowa", initials: "MS", role: "senior-technologist" },
  { id: "u-piotr-nowicki", name: "dr Piotr Nowicki", initials: "PN", role: "head-of-rd" },
  { id: "u-ewa-lis", name: "Ewa Lis", initials: "EL", role: "regulatory" },
  { id: "u-julia-bak", name: "Julia Bąk", initials: "JB", role: "marketing" },
]);

export function userById(id: string): User | undefined {
  return USERS.find((user) => user.id === id);
}

/** A person as a record names them (author, approver). */
export function ref(id: string): { id: string; name: string } {
  const user = userById(id);
  if (!user) throw new Error(`Unknown sample person ${id}`);
  return { id: user.id, name: user.name };
}
