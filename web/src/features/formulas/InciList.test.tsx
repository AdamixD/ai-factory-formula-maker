import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS, versionId } from "@/mocks/data/ids";

// "Skład INCI" for marketing (US-08; FR-31, BR-19; specs/037-formula-sheet-marketing-view spec US-3).

const section = () => screen.findByRole("region", { name: "Skład INCI" });
const KN07_V2 =
  "Aqua, Caprylic/Capric Triglyceride, Glycerin, Niacinamide, Butyrospermum Parkii Butter, Cetearyl Alcohol, Glyceryl Stearate, Phenoxyethanol, Tocopherol, Xanthan Gum, Parfum, Sodium Hyaluronate, Ethylhexylglycerin, Citric Acid";

describe("the INCI list of marketing (US-3)", () => {
  it("is the first section and shows the version in force as one line, without shares", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    const region = await section();
    expect(await within(region).findByText(KN07_V2)).toBeInTheDocument();
    expect(region).not.toHaveTextContent("%");
    expect(region).not.toHaveTextContent("Wersja nieobowiązująca");
    expect(screen.getAllByRole("region")[0]).toBe(region);
    expect(screen.queryByRole("region", { name: "Partia" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Skład" })).not.toBeInTheDocument();
  });

  it("copies the line and confirms it", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    const region = await section();
    await within(region).findByText(KN07_V2);
    const write = vi.spyOn(navigator.clipboard, "writeText");
    await u.click(within(region).getByRole("button", { name: "Kopiuj" }));
    expect(write).toHaveBeenCalledWith(KN07_V2);
    expect(await screen.findByText("Skopiowano skład INCI")).toBeInTheDocument();
  });

  it("says so when copying fails", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    const region = await section();
    await within(region).findByText(KN07_V2);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error("denied"));
    await u.click(within(region).getByRole("button", { name: "Kopiuj" }));
    expect(await within(region).findByRole("alert")).toHaveTextContent("Nie udało się skopiować składu INCI. Zaznacz tekst i skopiuj go ręcznie.");
  });

  it("marks a superseded version chosen in Wersje", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "1")}`, { as: PERSON_IDS.julia });
    const region = await section();
    expect(await within(region).findByText("Wersja nieobowiązująca")).toBeInTheDocument();
    expect(within(region).getByText(/^Aqua, /)).toBeInTheDocument();
  });

  it("offers a retry when the list cannot be loaded", async () => {
    server.use(http.get("/v1/formula-versions/:formulaVersionId/inci-list", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    const region = await section();
    expect(await within(region).findByText("Nie udało się wczytać składu INCI.")).toBeInTheDocument();
    server.resetHandlers();
    await userEvent.setup().click(within(region).getByRole("button", { name: /Spróbuj ponownie/ }));
    await waitFor(() => expect(within(region).getByText(KN07_V2)).toBeInTheDocument());
  });

  it("is not shown to the other roles", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.ewa });
    await screen.findByRole("region", { name: "Partia" });
    expect(screen.queryByRole("region", { name: "Skład INCI" })).not.toBeInTheDocument();
  });
});
