import { z } from "zod";
import type { UrlSearch } from "@/components/blocks/navigation";

// The page to open after signing in. Only a path of this application is kept (never another
// site), so a link cannot send a person elsewhere after sign-in.
const localPath = z
  .string()
  .max(500)
  .regex(/^\/(?![/\\])[^\s\\]*$/)
  .refine((path) => !path.startsWith("/sign-in"));

export const signInSearch: UrlSearch<{ redirect: string }> = {
  schema: z.object({ redirect: localPath.default("").catch("") }) as z.ZodType<{ redirect: string }>,
  defaults: { redirect: "" },
};
