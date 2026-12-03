import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { me, signIn as signInApi, signOut as signOutApi } from "@/api/session";
import { type Session, SessionContext, type SessionState } from "./session-context";

// Loads the signed-in person once and keeps it for the shell and the features (useSession).

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    me().then(
      (user) => current && setState({ status: "ready", user }),
      () => current && setState({ status: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const signIn = useCallback(async (userId: string) => {
    const user = await signInApi(userId);
    setState({ status: "ready", user });
    return user;
  }, []);

  const signOut = useCallback(async () => {
    await signOutApi();
    setState({ status: "ready", user: null });
  }, []);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<Session>(
    () => ({ state, user: state.status === "ready" ? state.user : null, signIn, signOut, retry }),
    [state, signIn, signOut, retry],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
