import { expect } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
import { signIn } from "@/api/session";
import { PERSON_IDS } from "@/mocks/data/ids";

// Helpers of the tests that call the mock API through the client (src/api/).

/** Signs a sample person in ("tomasz", "anna" …; src/mocks/data/users.ts). */
export const signInAs = (person: keyof typeof PERSON_IDS) => signIn(PERSON_IDS[person]);

/** The refusal a call ends with: its status, its code (a 409's, or the first invalid field's) and the invalid fields by JSON Pointer. */
export async function refusal(promise: Promise<unknown>): Promise<{ status: number; code?: string; fields: Record<string, string> }> {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  const refused = refusalOf(error);
  return { status: (error as ApiError).status, code: refused?.code, fields: refused?.fields ?? {} };
}
