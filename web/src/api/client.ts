import { z } from "zod";

// Shared API client of contracts/openapi.yaml: every response is parsed with the domain schema by
// the calling module, so a mismatch between the mock (or later the server) and the domain fails
// loudly. An error answer is an RFC 9457 problem (core's Problem): a refusal carries a stable
// `code`, never a message the screens show; each screen maps the codes to its own words.

export const ProblemErrorSchema = z.object({ pointer: z.string(), code: z.string(), detail: z.string() });
export const ProblemSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string().nullish(),
  code: z.string().nullish(),
  errors: z.array(ProblemErrorSchema).nullish(),
  trace_id: z.string().nullish(),
});
export type Problem = z.infer<typeof ProblemSchema>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The problem document of the answer, when it has one. */
    readonly problem?: Problem,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    // the body of an error answer is a problem document; it may be absent or unreadable
    const body: unknown = await response.json().catch(() => undefined);
    const problem = ProblemSchema.safeParse(body);
    throw new ApiError(response.status, `${init?.method ?? "GET"} ${path} failed with ${response.status}`, problem.success ? problem.data : undefined);
  }
  return response.status === 204 ? undefined : response.json();
}

/** A refusal of the API: the 409's code, or the 422's invalid fields by their JSON Pointer ("/lineSharePct") with their codes. */
export interface Refusal {
  status: 403 | 409 | 422;
  /** The 409's code; for a 422, the first field's. */
  code?: string;
  fields: Record<string, string>;
}

/** What the API refused, for a 403, 409 or 422; undefined for any other error. */
export function refusalOf(error: unknown): Refusal | undefined {
  if (!(error instanceof ApiError) || (error.status !== 403 && error.status !== 409 && error.status !== 422)) return undefined;
  const errors = error.problem?.errors ?? [];
  const fields = Object.fromEntries(errors.map((e) => [e.pointer, e.code]));
  return { status: error.status, code: error.problem?.code ?? errors[0]?.code ?? undefined, fields };
}

/** Whether an error is the API's "not found" (404). */
export const isNotFound = (error: unknown): boolean => error instanceof ApiError && error.status === 404;
