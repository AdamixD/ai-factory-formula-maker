import { describe, expect, it } from "vitest";
import { getFormula, listFormulas } from "@/api/formulas";
import { signIn } from "@/api/session";
import { ApiError } from "@/api/client";

// The mock filters by the signed-in role as the real API will (FR-05, FR-21).
describe("formulas mock", () => {
  it("refuses the list without a session", async () => {
    await expect(listFormulas()).rejects.toBeInstanceOf(ApiError);
  });

  it("lists all eight formulas with the work in progress for a technologist", async () => {
    await signIn("u-tomasz-wrobel");
    const rows = await listFormulas();
    expect(rows.map((row) => row.number).sort()).toEqual(["BL-05", "KN-07", "KR-15", "ML-09", "SR-11", "SZ-02", "TN-03", "ŻM-04"]);
    expect(rows.find((row) => row.number === "ŻM-04")?.inProgress).toEqual({ version: 2, state: "submitted" });
  });

  it("lists only formulas with an approved version, without work or authors, for marketing", async () => {
    await signIn("u-julia-bak");
    const rows = await listFormulas();
    expect(rows).toHaveLength(7);
    expect(rows.some((row) => row.number === "TN-03")).toBe(false);
    expect(rows.every((row) => row.inProgress === null && row.author === null)).toBe(true);
  });

  it("gives marketing only the approved versions of a formula and hides a draft-only formula", async () => {
    await signIn("u-julia-bak");
    expect((await getFormula("KN-07"))?.versions.map((v) => v.state)).toEqual(["approved", "superseded"]);
    expect(await getFormula("TN-03")).toBeNull();
  });

  it("finds a formula whose number has a Polish letter, and none for an unknown number", async () => {
    await signIn("u-ewa-lis");
    expect((await getFormula("ŻM-04"))?.name).toBe("Żel myjący do twarzy");
    expect(await getFormula("XX-99")).toBeNull();
  });
});
