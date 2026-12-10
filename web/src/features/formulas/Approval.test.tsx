import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { addLine, changeLine, createFormula, decideDeviation, getComposition, requestDeviation, returnVersion, submitVersion, withdrawVersion } from "@/api/formulas";
import { signIn, signOut } from "@/api/session";
import { renderApp } from "@/test/render";
import { formulaId, ingredientId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";

// The section "Zatwierdzanie", its dialogs, the deviation column of the limit table and the
// history on the formula page (US-05; specs/020-version-approval spec US-1…US-3).

const section = () => screen.findByRole("region", { name: "Zatwierdzanie" });
const history = () => screen.findByRole("table", { name: /^Historia wersji v/ });
const limits = () => screen.findByRole("table", { name: "Limity składników" });
const rowOf = (table: HTMLElement, text: string) => within(table).getAllByRole("row").find((row) => row.textContent?.includes(text));
const dialog = async (name: RegExp | string) => (await screen.findAllByRole("dialog", { name })).at(-1) as HTMLElement;
const confirmation = async (name: string) => (await screen.findAllByRole("alertdialog", { name })).at(-1) as HTMLElement;

const V3A = versionId("KN-07", "3A");
const PHENOXYETHANOL = ingredientId("Phenoxyethanol");

/** The share of Phenoxyethanol (S-011, phase C) in KN-07 v3 A, as its author. */
async function setPhenoxyethanol(share: string) {
  const line = (await getComposition(V3A)).phases[2]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-011")!;
  await changeLine(line.id, { phaseLetterCode: "c", rawMaterialId: rawMaterialId("S-011"), lineSharePct: share, qsFlag: false });
}

/** KN-07 v3 with its water marked q.s. (total 100 %), as Tomasz Wróbel, then signed out. */
async function kn07Within() {
  await signIn(PERSON_IDS.tomasz);
  const composition = await getComposition(V3A);
  const water = composition.phases[0]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-001")!;
  await changeLine(water.id, { phaseLetterCode: "a", rawMaterialId: rawMaterialId("S-001"), lineSharePct: null, qsFlag: true });
  await signOut();
}

describe("submit and withdraw (US-1)", () => {
  it("refuses KN-07 v3 at 99,980 % and lists what blocks its approval", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    const bar = await section();
    expect(await within(bar).findByText("v3 A · autor: Tomasz Wróbel")).toBeInTheDocument();
    expect(await within(bar).findByText("Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %.")).toBeInTheDocument();
    expect(bar).toHaveTextContent("Phenoxyethanol przekracza limit wewnętrzny 0,800 % – wymaga przyjętego odstępstwa.");
    expect(bar).toHaveTextContent("3 ostrzeżenia do potwierdzenia przez zatwierdzającego.");
    await u.click(within(bar).getByRole("button", { name: "Prześlij do zatwierdzenia" }));
    expect(await within(bar).findByRole("alert")).toHaveTextContent("Nie można wykonać działaniaSuma składu to 99,980 %");
  });

  it("submits a draft within the tolerance, locks it and lets the author withdraw it", async () => {
    await kn07Within();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    const bar = await section();
    await u.click(await within(bar).findByRole("button", { name: "Prześlij do zatwierdzenia" }));
    expect(await screen.findByText("Przesłano v3 A do zatwierdzenia")).toBeInTheDocument();
    expect(await within(bar).findByText(/^v3 A · Tomasz Wróbel · .* · czeka na decyzję recenzenta$/)).toBeInTheDocument();
    expect(within(bar).getByText("Wersję zatwierdza recenzent, który jej nie edytował.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Dodaj fazę/ })).not.toBeInTheDocument();
    expect(rowOf(await history(), "Przesłana do zatwierdzenia")).toHaveTextContent("Tomasz Wróbel");
    await u.click(within(bar).getByRole("button", { name: "Wycofaj" }));
    await u.click(within(await confirmation("Wycofać v3 A do szkicu?")).getByRole("button", { name: "Wycofaj do szkicu" }));
    expect(await within(bar).findByText("v3 A · autor: Tomasz Wróbel")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Dodaj fazę D" })).toBeInTheDocument();
  }, 15_000);

  it("offers no approval action to regulatory", async () => {
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.ewa });
    const bar = await section();
    await within(bar).findByText(/^v2 A · Kamil Duda/);
    expect(within(bar).queryAllByRole("button")).toEqual([]);
    expect(within(bar).getByText("Wersję zatwierdza recenzent, który jej nie edytował.")).toBeInTheDocument();
  });
});

describe("approve or return (US-2)", () => {
  it("approves ŻM-04 v2 once every warning is ticked and supersedes v1", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.anna });
    const bar = await section();
    await u.click(await within(bar).findByRole("button", { name: "Zatwierdź" }));
    const approve = await dialog("Zatwierdzić wersję v2 A?");
    const confirm = within(approve).getByRole("button", { name: "Zatwierdź wersję" });
    const boxes = within(approve).getAllByRole("checkbox");
    expect(boxes.length).toBeGreaterThan(0);
    expect(confirm).toBeDisabled();
    for (const box of boxes) await u.click(box);
    expect(confirm).toBeEnabled();
    await u.click(confirm);
    expect(await screen.findByText("Zatwierdzono v2 A")).toBeInTheDocument();
    expect(await within(bar).findByText(/^v2 · zatwierdzenie: Anna Kowal · .* · tylko do odczytu$/)).toBeInTheDocument();
    expect(within(bar).queryAllByRole("button")).toEqual([]);
    const versions = await screen.findByRole("table", { name: "Wersje receptury ŻM-04" });
    expect(rowOf(versions, "v1")).toHaveTextContent("Zastąpiona");
    expect(rowOf(await history(), "Zatwierdzona")).toHaveTextContent("Potwierdzone ostrzeżenia:");
  }, 15_000);

  it("returns a version only with a comment, which its author then sees above the composition", async () => {
    const u = userEvent.setup();
    const { unmount } = renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.anna });
    await u.click(await within(await section()).findByRole("button", { name: "Zwróć" }));
    const giveBack = await dialog("Zwrócić v2 A do poprawy?");
    await u.click(within(giveBack).getByRole("button", { name: "Zwróć do poprawy" }));
    expect(await within(giveBack).findAllByText("Wpisz komentarz")).not.toHaveLength(0);
    // The error summary takes the focus a frame later; type only after it has.
    await waitFor(() => expect(within(giveBack).getByRole("alert")).toHaveFocus());
    await u.type(within(giveBack).getByLabelText("Komentarz dla autora"), "Proszę obniżyć pH.");
    await u.click(within(giveBack).getByRole("button", { name: "Zwróć do poprawy" }));
    // The page behind a modal is hidden from the accessibility tree until the dialog has left.
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Zwrócić v2 A do poprawy?" })).not.toBeInTheDocument(), { timeout: 5000 });
    expect(await within(await section()).findByText("v2 A · autor: Kamil Duda")).toBeInTheDocument();
    unmount();
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.kamil });
    const bar = await section();
    expect(await within(bar).findByText(/^Zwrócona do poprawy .* – Anna Kowal$/)).toBeInTheDocument();
    expect(bar).toHaveTextContent("Proszę obniżyć pH.");
  }, 15_000);

  it("shows ML-09 v2's earlier return and its history", async () => {
    renderApp(`/formulas/${formulaId("ML-09")}`, { as: PERSON_IDS.magdalena });
    const bar = await section();
    expect(await within(bar).findByText("Zwrócona do poprawy 26 lis 2026 – Anna Kowal")).toBeInTheDocument();
    const rows = within(await history()).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell")[1]?.textContent)).toEqual(["Przesłana do zatwierdzenia", "Zwrócona do poprawy"]);
  });

  it("tells a reviewer who edited the version why there is no approval", async () => {
    await signIn(PERSON_IDS.anna);
    const tn09 = await createFormula({ formulaNum: "TN-09", formulaName: "Tonik testowy", productTypeCode: "rinse_off" });
    await addLine(tn09.versions[0]!.id, { phaseLetterCode: "a", rawMaterialId: rawMaterialId("S-001"), lineSharePct: null, qsFlag: true });
    await submitVersion(tn09.versions[0]!.id);
    await signOut();
    renderApp(`/formulas/${tn09.id}`, { as: PERSON_IDS.anna });
    const bar = await section();
    expect(await within(bar).findByText("Wersję zatwierdza recenzent, który jej nie edytował.")).toBeInTheDocument();
    expect(within(bar).queryByRole("button", { name: "Zatwierdź" })).not.toBeInTheDocument();
  });
});

describe("deviations (US-3)", () => {
  it("lets the author request a deviation in the limit table", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await u.click(await within(await limits()).findByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" }));
    const request = await dialog("Odstępstwo: Phenoxyethanol");
    await u.type(within(request).getByLabelText("Uzasadnienie"), "Konserwacja przy pH 6,0.");
    await u.click(within(request).getByRole("button", { name: "Poproś o odstępstwo" }));
    expect(await screen.findByText("Poproszono o odstępstwo: Phenoxyethanol")).toBeInTheDocument();
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Odstępstwo do decyzjiTomasz Wróbel"));
    expect(within(await limits()).queryByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" })).not.toBeInTheDocument();
  });

  it("lets the head of R&D accept a request, and reject one only with a comment", async () => {
    await signIn(PERSON_IDS.tomasz);
    await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja przy pH 6,0.");
    await signOut();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.piotr });
    const bar = await section();
    expect(await within(bar).findByText("Konserwacja przy pH 6,0.")).toBeInTheDocument();
    await u.click(within(await limits()).getByRole("button", { name: "Odrzuć odstępstwo: Phenoxyethanol" }));
    const reject = await dialog("Odrzucić odstępstwo: Phenoxyethanol?");
    await u.click(within(reject).getByRole("button", { name: "Odrzuć odstępstwo" }));
    expect(await within(reject).findAllByText("Wpisz komentarz")).not.toHaveLength(0);
    await waitFor(() => expect(within(reject).getByRole("alert")).toHaveFocus());
    await u.click(within(reject).getByRole("button", { name: "Anuluj" }));
    await u.click(within(bar).getByRole("button", { name: "Przyjmij" }));
    await u.click(within(await confirmation("Przyjąć odstępstwo: Phenoxyethanol?")).getByRole("button", { name: "Przyjmij odstępstwo" }));
    expect(await screen.findByText("Przyjęto odstępstwo: Phenoxyethanol")).toBeInTheDocument();
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Odstępstwo przyjętedr Piotr Nowicki"));
    expect(bar).not.toHaveTextContent("wymaga przyjętego odstępstwa");
  }, 15_000);

  it("marks a formula with a pending request on the list and filters by it", async () => {
    await signIn(PERSON_IDS.tomasz);
    await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await signOut();
    renderApp("/formulas?work=%5B%22deviation%22%5D", { as: PERSON_IDS.piotr });
    const table = await screen.findByRole("table", { name: "Receptury" });
    await waitFor(() => expect(within(table).getAllByRole("row")).toHaveLength(2));
    expect(rowOf(table, "KN-07")).toHaveTextContent("Odstępstwo do decyzji");
  });

  it("shows a lapsed deviation when the author raises the total above the accepted one", async () => {
    await signIn(PERSON_IDS.tomasz);
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await signIn(PERSON_IDS.piotr);
    await decideDeviation(requested.deviations[0]!.id, true);
    await signIn(PERSON_IDS.tomasz);
    await setPhenoxyethanol("0.95");
    await signOut();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("Odstępstwo wygasłosuma składnika wzrosła ponad przyjęte 0,900 %"));
    expect(within(await limits()).getByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" })).toBeInTheDocument();
  });

  it("says that a legal limit allows no deviation", async () => {
    await signIn(PERSON_IDS.tomasz);
    await setPhenoxyethanol("1.2");
    await signOut();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await waitFor(async () => expect(rowOf(await limits(), "Phenoxyethanol")).toHaveTextContent("od limitu prawnego nie ma odstępstwa"));
    expect(within(await limits()).queryByRole("button", { name: "Poproś o odstępstwo: Phenoxyethanol" })).not.toBeInTheDocument();
  });

  it("shows KR-15 v1's deviation request and acceptance in its history", async () => {
    renderApp(`/formulas/${formulaId("KR-15")}`, { as: PERSON_IDS.anna });
    const rows = within(await history()).getAllByRole("row").slice(1);
    expect(rows.map((r) => within(r).getAllByRole("cell")[1]?.textContent)).toEqual(["Prośba o odstępstwo", "Odstępstwo przyjęte", "Zatwierdzona"]);
    expect(rows[1]).toHaveTextContent("Phenoxyethanol 0,950 %");
  });
});

describe("who sees the section and refusals inside the dialogs", () => {
  it("shows marketing no approval section", async () => {
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.julia });
    await screen.findByRole("region", { name: "Wersje" });
    expect(screen.queryByRole("region", { name: "Zatwierdzanie" })).not.toBeInTheDocument();
  });

  it("keeps the return dialog open with the refusal when the version changed meanwhile", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.anna });
    await u.click(await within(await section()).findByRole("button", { name: "Zwróć" }));
    const giveBack = await dialog("Zwrócić v2 A do poprawy?");
    // Kamil Duda withdraws the version while the dialog is open.
    await signIn(PERSON_IDS.kamil);
    await withdrawVersion(versionId("ŻM-04", "2A"));
    await signIn(PERSON_IDS.anna);
    await u.type(within(giveBack).getByLabelText("Komentarz dla autora"), "Proszę obniżyć pH.");
    await u.click(within(giveBack).getByRole("button", { name: "Zwróć do poprawy" }));
    expect(await within(giveBack).findByText("Wersja zmieniła się – odśwież stronę.")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Zwrócić v2 A do poprawy?" })).toBeInTheDocument();
  }, 15_000);

  it("keeps the approval dialog open with the refusal when the version changed meanwhile", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("ŻM-04")}`, { as: PERSON_IDS.anna });
    await u.click(await within(await section()).findByRole("button", { name: "Zatwierdź" }));
    const approve = await dialog("Zatwierdzić wersję v2 A?");
    await signIn(PERSON_IDS.kamil);
    await withdrawVersion(versionId("ŻM-04", "2A"));
    await signIn(PERSON_IDS.anna);
    for (const box of within(approve).getAllByRole("checkbox")) await u.click(box);
    await u.click(within(approve).getByRole("button", { name: "Zatwierdź wersję" }));
    expect(await within(approve).findByText("Wersja zmieniła się – odśwież stronę.")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Zatwierdzić wersję v2 A?" })).toBeInTheDocument();
  }, 15_000);

  it("keeps the withdrawal confirmation open with its reason when the version changed meanwhile", async () => {
    await kn07Within();
    await signIn(PERSON_IDS.tomasz);
    await submitVersion(V3A);
    await signOut();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.tomasz });
    await u.click(await within(await section()).findByRole("button", { name: "Wycofaj" }));
    const withdraw = await confirmation("Wycofać v3 A do szkicu?");
    await signIn(PERSON_IDS.anna);
    await returnVersion(V3A, "Proszę poprawić.");
    await signIn(PERSON_IDS.tomasz);
    await u.click(within(withdraw).getByRole("button", { name: "Wycofaj do szkicu" }));
    expect(await within(withdraw).findByText("Nie można: Wersja zmieniła się – odśwież stronę.")).toBeInTheDocument();
    expect(screen.getByRole("alertdialog", { name: "Wycofać v3 A do szkicu?" })).toBeInTheDocument();
  }, 15_000);
});
