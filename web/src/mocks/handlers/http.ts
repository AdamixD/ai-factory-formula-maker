import { HttpResponse } from "msw";
import type { z } from "zod";
import type { Change } from "@/domain/change";
import { can, type Right, type User } from "@/domain/user";
import { sessionUser, unauthorised } from "./session";

// What every mock handler answers as a real API would: 401 without a session, 403 without the
// right, 400 `{ field, message }` for invalid input, 409 `{ field?, message }` when a rule refuses
// the change, 404 for an unknown record.

export const changeBy = (user: User): Change => ({ by: { id: user.id, name: user.name }, at: new Date().toISOString() });

export const invalid = (field: string, message: string) => HttpResponse.json({ field, message }, { status: 400 });
export const refused = (message: string, field?: string) => HttpResponse.json(field ? { field, message } : { message }, { status: 409 });
export const notFound = (what: string) => HttpResponse.json({ message: `No such ${what}` }, { status: 404 });
export const forbidden = (message = "Not allowed for this role") => HttpResponse.json({ message }, { status: 403 });

/** The signed-in person with `right`, or the response that refuses the request. */
export function authorise(right: Right): User | Response {
  const user = sessionUser();
  if (!user) return unauthorised();
  if (!can(user.role, right)) return forbidden();
  return user;
}

/** The parsed body, or a 400 naming the first invalid field. */
export async function parse<T>(request: Request, schema: z.ZodType<T>): Promise<T | Response> {
  const result = schema.safeParse(await request.json().catch(() => undefined));
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  return invalid(issue?.path.map(String).join(".") || "body", issue?.message ?? "Invalid input");
}
