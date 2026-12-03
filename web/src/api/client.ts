// Shared API client: every response is parsed with the domain schema by the calling module, so a
// mismatch between the mock (or later the server) and the domain fails loudly.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The parsed JSON body of the error response, when there is one. */
    readonly body?: unknown,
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
    // the body of an error response is optional (a field error, a message); it may be absent
    const body: unknown = await response.json().catch(() => undefined);
    throw new ApiError(response.status, `${init?.method ?? "GET"} ${path} failed with ${response.status}`, body);
  }
  return response.status === 204 ? undefined : response.json();
}

/** What the API said about a refused request: the field it concerns and its message, when given. */
export function refusalOf(error: unknown): { field?: string; message?: string } | undefined {
  if (!(error instanceof ApiError) || (error.status !== 400 && error.status !== 409)) return undefined;
  const body = (typeof error.body === "object" && error.body !== null ? error.body : {}) as Record<string, unknown>;
  return {
    field: typeof body.field === "string" ? body.field : undefined,
    message: typeof body.message === "string" ? body.message : undefined,
  };
}
