import { HttpResponse, http } from "msw";
import { z } from "zod";
import type { CurrentUser } from "@/domain/user";
import { currentUserOf, USERS, userById } from "../data/users";
import { scenarioResponse } from "../scenario";
import { invalid, unauthorised } from "./http";

// The signed-in user (contract getCurrentUser, `/v1/me`) and the prototype's stand-in for the
// company sign-in (`/api/users`, `/api/session`: outside the contract until T-12 signs in with the
// company account). The signed-in person is kept in the page's sessionStorage, so a reload keeps
// the session for the tab and an end-to-end test can start signed in (e2e/session.ts).

const KEY = "mock-session";

/** The signed-in user of the mock session with the application roles of their group, if any. */
export function sessionUser(): CurrentUser | undefined {
  if (typeof sessionStorage === "undefined") return undefined;
  const id = sessionStorage.getItem(KEY);
  const person = id ? userById(id) : undefined;
  return person ? currentUserOf(person) : undefined;
}

export function resetSession(): void {
  if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(KEY);
}

const SignIn = z.object({ userId: z.string() });

export const sessionHandlers = [
  http.get("/api/users", async () => (await scenarioResponse("users", [])) ?? HttpResponse.json(USERS)),
  http.post("/api/session", async ({ request }) => {
    const scenario = await scenarioResponse("session", {});
    if (scenario) return scenario;
    const parsed = SignIn.safeParse(await request.json());
    const person = parsed.success ? userById(parsed.data.userId) : undefined;
    if (!person) return invalid({ pointer: "/userId", code: "person-unknown", detail: "Choose a person from the list." });
    sessionStorage.setItem(KEY, person.id);
    return HttpResponse.json(currentUserOf(person));
  }),
  http.get("/v1/me", () => {
    const user = sessionUser();
    return user ? HttpResponse.json(user) : unauthorised();
  }),
  http.delete("/api/session", () => {
    resetSession();
    return new HttpResponse(null, { status: 204 });
  }),
];
