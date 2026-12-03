import type { Page } from "@playwright/test";

/** Starts the pages this test loads next with a sample person signed in (src/mocks/data/users.ts). */
export async function signedInAs(page: Page, userId: string) {
  await page.addInitScript((id) => window.sessionStorage.setItem("mock-session", id), userId);
}

export const PEOPLE = {
  technologist: "u-tomasz-wrobel",
  senior: "u-anna-kowal",
  head: "u-piotr-nowicki",
  regulatory: "u-ewa-lis",
  marketing: "u-julia-bak",
} as const;
