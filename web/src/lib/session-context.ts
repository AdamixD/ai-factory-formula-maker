import { createContext, useContext } from "react";
import type { User } from "@/domain/user";

// The signed-in person, shared by the shell (app/) and the features (specs/006-walking-skeleton,
// research.md R1). The prototype reads it from the mocked "who am I" resource; SessionProvider
// (src/lib/session.tsx) loads it.

export type SessionState = { status: "loading" } | { status: "failed" } | { status: "ready"; user: User | null };

export interface Session {
  state: SessionState;
  /** The signed-in person; null while loading, after a failure or without a session. */
  user: User | null;
  signIn: (userId: string) => Promise<User>;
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
