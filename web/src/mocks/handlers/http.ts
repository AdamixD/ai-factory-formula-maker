import { HttpResponse } from "msw";
import type { z } from "zod";
import { type CurrentUser, hasRole, type Role } from "@/domain/user";
import { sessionUser } from "./session";

// What every mock handler answers as the API of contracts/openapi.yaml would: RFC 9457 problem
// documents (GR-ERR-003) with core's Problem – 401 without a session, 403 without the operation's
// application role or when a rule about who acted refuses (BR-09), 404 for an unknown record, 409
// with the refusal's `code` when a rule over stored state refuses, 422 with one `errors[]` entry
// (`pointer`, `code`) per invalid field. A code is the vector's error code when an invariant
// refuses (section Invariants of the contract).

const TITLES: Record<number, string> = { 401: "Unauthorized", 403: "Forbidden", 404: "Not Found", 409: "Conflict", 422: "Unprocessable Content", 503: "Service Unavailable" };

export type ProblemError = { pointer: string; code: string; detail: string };

/** A problem document; a 5xx carries only type, title, status and trace_id (GR-ERR-004). */
export function problem(status: number, extra: { detail?: string; code?: string; errors?: ProblemError[] } = {}): Response {
  const body = { type: "about:blank", title: TITLES[status] ?? "Error", status, ...(status >= 500 ? { trace_id: null } : extra) };
  return HttpResponse.json(body, { status, headers: { "Content-Type": "application/problem+json" } });
}

export const unauthorised = () => problem(401, { detail: "Sign in first." });
export const forbidden = (detail = "The caller lacks the operation's application role.") => problem(403, { detail });
export const notFound = (what: string) => problem(404, { detail: `No such ${what}.` });

/** A rule over stored state refuses the step: 409 with the refusal's code (contract Conflict). */
export const refused = (code: string, detail: string) => problem(409, { code, detail });

/**
 * PROVISIONAL: a 409 of an operation still planned for US-13 or US-14 whose code the contract does
 * not name yet. The code is the prototype's proposal for US-13's grilling, never a contract code:
 * the contract decides it there (core Bug #486 adds `x-preconditions` for such state refusals;
 * specs/102-prototype-contract research R6).
 */
export const provisional = (code: string, detail: string) => refused(code, detail);

/** Invalid fields: 422 with one entry per field (contract ValidationFailed). */
export const invalid = (...errors: ProblemError[]) => problem(422, { detail: "The request is not valid.", errors });

/** The signed-in user with the operation's application role, or the response that refuses the request. */
export function authorise(role: Role): CurrentUser | Response {
  const user = sessionUser();
  if (!user) return unauthorised();
  if (!hasRole(user, role)) return forbidden();
  return user;
}

/**
 * The parsed body, or a 422 naming every invalid field: its JSON Pointer and the vector's error code
 * of a refine (`params.code`), otherwise Zod's issue code, as the backend gives Pydantic's error type.
 */
export async function parse<T>(request: Request, schema: z.ZodType<T>): Promise<T | Response> {
  const result = schema.safeParse(await request.json().catch(() => undefined));
  if (result.success) return result.data;
  return invalid(
    ...result.error.issues.map((issue) => {
      const own: unknown = issue.code === "custom" ? issue.params?.code : undefined;
      return { pointer: `/${issue.path.map(String).join("/")}`.replace(/\/$/, ""), code: typeof own === "string" ? own : issue.code, detail: issue.message };
    }),
  );
}

/** Now, as the API stamps a change. */
export const now = () => new Date().toISOString();
