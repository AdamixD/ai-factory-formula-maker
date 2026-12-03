import { z } from "zod";
import { PersonRefSchema } from "./user";

// Who changed a record and when (NFR-02; specs/011-raw-material-catalogue/data-model.md › Change).
// Only the last change is shown; `by: null` is the initial load of the catalogue.
export const ChangeSchema = z.object({
  by: PersonRefSchema.nullable(),
  at: z.iso.datetime(),
});
export type Change = z.infer<typeof ChangeSchema>;

/** Today's date in the browser's time zone, as RRRR-MM-DD (price dates, verification dates). */
export function today(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
