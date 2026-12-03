import type { Change } from "@/domain/change";

// "Ostatnia zmiana: kto i kiedy" of a raw material, an ingredient or a limit (NFR-02). The initial
// load of the catalogue has no person.
export function changedBy(change: Change): string {
  return change.by ? change.by.name : "Wczytanie początkowe";
}
