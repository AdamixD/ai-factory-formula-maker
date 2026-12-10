import { type CurrentUser, CurrentUserSchema, type SamplePerson, SamplePersonListSchema } from "@/domain/user";
import { ApiError, request } from "./client";

// The signed-in user (contract getCurrentUser) and the prototype's stand-in for the company
// sign-in (`/api/users`, `/api/session`, outside the contract until T-12).

/** The sample people who may sign in (the picker of the start screen). */
export async function listUsers(): Promise<SamplePerson[]> {
  return SamplePersonListSchema.parse(await request("/api/users"));
}

export async function signIn(userId: string): Promise<CurrentUser> {
  return CurrentUserSchema.parse(await request("/api/session", { method: "POST", body: JSON.stringify({ userId }) }));
}

/** The signed-in user with their application roles, or null without a session. */
export async function me(): Promise<CurrentUser | null> {
  try {
    return CurrentUserSchema.parse(await request("/v1/me"));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function signOut(): Promise<void> {
  await request("/api/session", { method: "DELETE" });
}
