import { type User, UserListSchema, UserSchema } from "@/domain/user";
import { ApiError, request } from "./client";

// The sign-in of the prototype (mocked single sign-on; the real one is decided at P3).

/** The people who may sign in (the picker of the start screen). */
export async function listUsers(): Promise<User[]> {
  return UserListSchema.parse(await request("/api/users"));
}

export async function signIn(userId: string): Promise<User> {
  return UserSchema.parse(await request("/api/session", { method: "POST", body: JSON.stringify({ userId }) }));
}

/** The signed-in person, or null without a session. */
export async function me(): Promise<User | null> {
  try {
    return UserSchema.parse(await request("/api/me"));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function signOut(): Promise<void> {
  await request("/api/session", { method: "DELETE" });
}
