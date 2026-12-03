import { HttpResponse, http } from "msw";
import { z } from "zod";
import type { User } from "@/domain/user";
import { USERS, userById } from "../data/users";
import { scenarioResponse } from "../scenario";

// The sign-in of the prototype, a stand-in for the company's single sign-on (P3 decides the
// real one). The signed-in person is kept in the page's sessionStorage, so a reload keeps the
// session for the tab and an end-to-end test can start signed in (e2e/session.ts).

const KEY = "mock-session";

/** The signed-in person of the mock session, if any. */
export function sessionUser(): User | undefined {
  if (typeof sessionStorage === "undefined") return undefined;
  const id = sessionStorage.getItem(KEY);
  return id ? userById(id) : undefined;
}

export function resetSession(): void {
  if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(KEY);
}

const unauthorised = () => HttpResponse.json({ message: "Sign in first" }, { status: 401 });

const SignIn = z.object({ userId: z.string() });

export const sessionHandlers = [
  http.get("/api/users", async () => (await scenarioResponse("users", [])) ?? HttpResponse.json(USERS)),
  http.post("/api/session", async ({ request }) => {
    const scenario = await scenarioResponse("session", {});
    if (scenario) return scenario;
    const parsed = SignIn.safeParse(await request.json());
    const user = parsed.success ? userById(parsed.data.userId) : undefined;
    if (!user) return HttpResponse.json({ field: "userId", message: "Choose a person from the list" }, { status: 400 });
    sessionStorage.setItem(KEY, user.id);
    return HttpResponse.json(user);
  }),
  http.get("/api/me", () => {
    const user = sessionUser();
    return user ? HttpResponse.json(user) : unauthorised();
  }),
  http.delete("/api/session", () => {
    resetSession();
    return new HttpResponse(null, { status: 204 });
  }),
];

export { unauthorised };
