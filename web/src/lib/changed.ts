import { isInitialLoad, type UserRef } from "@/domain/user";

// "Ostatnia zmiana: kto i kiedy" of a raw material, an ingredient or a limit (NFR-02). The initial
// load of the catalogue was made by the System user (FR-03), shown without a person.
export function changedBy(changedBy: UserRef | null): string {
  return changedBy && !isInitialLoad(changedBy) ? changedBy.userName : "Wczytanie początkowe";
}
