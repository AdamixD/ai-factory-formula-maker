import { z } from "zod";

// The product type of a formula version, which selects the limits of the check (FR-27, BR-05,
// BR-11; contract ProductType).

export const PRODUCT_TYPES = ["leave_on", "rinse_off"] as const;
export const ProductTypeSchema = z.enum(PRODUCT_TYPES);
export type ProductType = z.infer<typeof ProductTypeSchema>;
