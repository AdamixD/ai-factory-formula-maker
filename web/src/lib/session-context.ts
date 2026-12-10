import { createContext, useContext } from "react";
import type { CurrentUser } from "@/domain/user";

// The signed-in person, shared by the shell (app/) and the features (specs/006-walking-skeleton,
// research.md R1). The prototype reads it from the mocked "who am I" resource; SessionProvider
// (src/lib/session.tsx) loads it from "who am I" (contract getCurrentUser) with the application
// roles of the user's token (ADR-0002).

export type SessionState = { status: "loading" } | { status: "failed" } | { status: "ready"; user: CurrentUser | null };

export interface Session {
  state: SessionState;
  /** The signed-in person; null while loading, after a failure or without a session. */
  user: CurrentUser | null;
  signIn: (userId: string) => Promise<CurrentUser>;
  signOut: () => Promise<void>;
  /** Loads the session again after a failure. */
  retry: () => void;
}

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider (src/app/App.tsx)");
  return session;
}
