import type { Page } from "@playwright/test";
import { PERSON_IDS } from "./ids";

/**
 * The fixed time of the product's tests: after the last sample event (KN-07 v3 B was submitted on
 * 2026-12-02), so actions taken in a test are dated after the sample history (#27 R3-7; US-06,
 * specs/029-parallel-variants research R10). `e2e/state.ts` belongs to ai-factory-core and fixes
 * 2026-01-15 for every context; until core makes that time configurable (ai-factory-core#146),
 * `signedInAs` sets the product's time on the page, which every test of a signed-in person calls
 * before its first navigation.
 */
export const PRODUCT_TIME = "2026-12-15T09:00:00Z";

/** Starts the pages this test loads next with a sample person signed in (src/mocks/data/users.ts), at the product's time. */
export async function signedInAs(page: Page, userId: string) {
  await page.clock.setFixedTime(PRODUCT_TIME);
  await page.addInitScript((id) => window.sessionStorage.setItem("mock-session", id), userId);
}

export const PEOPLE = {
  technologist: PERSON_IDS.tomasz,
  senior: PERSON_IDS.anna,
  head: PERSON_IDS.piotr,
  regulatory: PERSON_IDS.ewa,
  marketing: PERSON_IDS.julia,
} as const;
