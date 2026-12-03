import type { StatusOptions } from "@/components/blocks/data-table";

// Texts of the raw material catalogue, in the department's language (US-02 grilling, NFR-01).

export type RawMaterialState = "active" | "inactive";

export const STATE: StatusOptions<RawMaterialState> = {
  active: { label: "Aktywny", tone: "success" },
  inactive: { label: "Nieaktywny", tone: "neutral" },
};

/** "w 1 recepturze", "w 3 recepturach": where a raw material is used. */
export const inFormulas = (count: number) => (count === 1 ? "w 1 recepturze" : `w ${count} recepturach`);
