import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { discardVersion, getComposition, startVariant, takeOverVersion } from "@/api/formulas";
import { setRawMaterialStatus } from "@/api/raw-materials";
import { signIn, signOut } from "@/api/session";
import { today } from "@/domain/change";
import { store } from "@/mocks/store";
import { renderApp } from "@/test/render";
import { formulaId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";

// Taking over, discarding and copying a draft on the formula page (US-09; FR-22, FR-23, FR-35;
// spec US-1…US-3). KN-07: v2 in force, v3 A (draft, Tomasz Wróbel), v3 B (submitted, Kamil Duda);
// TN-03: v1 A only (draft, Kamil Duda).

const versions = () => screen.findByRole("table", { name: /^Wersje receptury/ });
const section = () => screen.findByRole("region", { name: "Zatwierdzanie" });
const rowOf = (table: HTMLElement, name: string) =>
  within(table)
    .getAllByRole("row")
    .find((row) => new RegExp(`^${name}( ·|wariant|typ)`).test(row.querySelectorAll("td")[1]?.textContent ?? ""));
const dialog = async (name: RegExp | string) => (await screen.findAllByRole("dialog", { name })).at(-1) as HTMLElement;
/** Today in the screens' medium format: unit tests run on the real date. */
const todayText = new Intl.DateTimeFormat("pl", { dateStyle: "medium" }).format(new Date(`${today()}T00:00:00`));
const alertDialog = async (name: RegExp | string) => (await screen.findAllByRole("alertdialog", { name })).at(-1) as HTMLElement;

describe("taking over a draft variant (US-1)", () => {
  it("makes Kamil Duda the author of Tomasz Wróbel's v3 A and records it", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.kamil });
    const approval = await section();
    expect(within(approval).queryByRole("button", { name: "Prześlij do zatwierdzenia" })).not.toBeInTheDocument();
    expect(within(approval).queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
    await u.click(await within(approval).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v3 A?");
    expect(confirm).toHaveTextContent("Dotychczasowy autor (Tomasz Wróbel) zostaje wśród osób, które go edytowały");
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await screen.findByText("Przejęto wariant v3 A")).toBeInTheDocument();
    expect(await within(await section()).findByText("v3 A · autor: Kamil Duda")).toBeInTheDocument();
    expect(within(await section()).getByRole("button", { name: "Odrzuć wariant" })).toBeInTheDocument();
    expect(rowOf(await versions(), "v3 A")).toHaveTextContent("SzkicKamil Duda");
    const history = await screen.findByRole("table", { name: "Historia wersji v3 A" });
    expect(within(history).getAllByRole("row").at(-1)).toHaveTextContent(/PrzejętyKamil Dudapoprzedni autor: Tomasz Wróbel$/);
  });

  it("offers no take-over of a submitted variant, of one's own draft or to roles that do not edit formulas", async () => {
    const view = renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3B")}`, { as: PERSON_IDS.tomasz });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
    view.unmount();
    const own = renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.tomasz });
    await within(await section()).findByText("v3 A · autor: Tomasz Wróbel");
    expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
    own.unmount();
    for (const person of [PERSON_IDS.piotr, PERSON_IDS.ewa]) {
      const other = renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: person });
      await within(await section()).findByText("v3 A · autor: Tomasz Wróbel");
      expect(screen.queryByRole("button", { name: "Przejmij wariant" })).not.toBeInTheDocument();
      other.unmount();
    }
  });

  it("tells in the dialog that someone else took the variant over in the meantime", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.kamil });
    await u.click(await within(await section()).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v3 A?");
    await signIn(PERSON_IDS.anna);
    await takeOverVersion(versionId("KN-07", "3A"));
    await signIn(PERSON_IDS.kamil);
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await within(confirm).findByText("Nie można: Wariant ma już innego autora.")).toBeInTheDocument();
  });
});

describe("a stale page (spec Edge Cases)", () => {
  it("tells why a discard is refused after a take-over and shows the variant's new author", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.tomasz });
    await u.click(await within(await section()).findByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v3 A?");
    await signIn(PERSON_IDS.kamil);
    await takeOverVersion(versionId("KN-07", "3A"));
    await signIn(PERSON_IDS.tomasz);
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await within(confirm).findByText("Nie można: Wariant ma już innego autora.")).toBeInTheDocument();
    // The page under the dialog has reloaded the formula.
    await u.click(within(confirm).getByRole("button", { name: "Anuluj" }));
    expect(await within(await section()).findByText("v3 A · autor: Kamil Duda")).toBeInTheDocument();
    expect(within(await section()).queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
  });
});

describe("a formula discarded meanwhile (spec Edge Cases)", () => {
  it("leaves for the formula list and says why", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.tomasz });
    await u.click(await within(await section()).findByRole("button", { name: "Przejmij wariant" }));
    const confirm = await alertDialog("Przejąć wariant v1 A?");
    await signIn(PERSON_IDS.kamil);
    await discardVersion(versionId("TN-03", "1A"));
    await signIn(PERSON_IDS.tomasz);
    await u.click(within(confirm).getByRole("button", { name: "Przejmij wariant" }));
    expect(await screen.findByText("Receptura TN-03 została odrzucona")).toBeInTheDocument();
    expect(screen.getByText("Wariant nie jest już szkicem.")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Receptury" })).toBeInTheDocument();
  });
});

describe("copying with an inactive raw material (AC US3/5)", () => {
  it("keeps the line and warns in Skład of the copy", async () => {
    await signIn(PERSON_IDS.anna);
    await setRawMaterialStatus(rawMaterialId("S-012"), "inactive");
    await signOut();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3B")}`, { as: PERSON_IDS.tomasz });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    await u.click(within(await screen.findByRole("region", { name: "Wersje" })).getByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "KN-25");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await screen.findByRole("table", { name: "Skład receptury KN-25 v1 A" })).toBeInTheDocument();
    expect(await screen.findByText("Skład zawiera surowiec nieaktywny")).toBeInTheDocument();
  });
});

describe("discarding a draft variant (US-2)", () => {
  it("keeps a row of the discarded variant and shows the version the page opens with", async () => {
    await signIn(PERSON_IDS.tomasz);
    const v3c = await startVariant(formulaId("KN-07"), versionId("KN-07", "2"));
    await signOut();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${v3c.id}`, { as: PERSON_IDS.tomasz });
    await within(await section()).findByText("v3 C · autor: Tomasz Wróbel");
    await u.click(within(await section()).getByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v3 C?");
    expect(confirm).toHaveTextContent("Tej operacji nie można cofnąć.");
    expect(confirm).toHaveTextContent("zostanie ślad, kto i kiedy go odrzucił");
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await screen.findByText("Odrzucono wariant v3 C")).toBeInTheDocument();
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
    const row = rowOf(await versions(), "v3 C")!;
    expect(row).toHaveTextContent(`Odrzuconyodrzucenie: Tomasz Wróbel, ${todayText}`);
    expect(within(row).queryByRole("checkbox")).not.toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: "Pokaż v3 C" })).not.toBeInTheDocument();
    // The version choice of "Skład" lists every version but the discarded one (FR-009).
    await u.click(screen.getByLabelText("Wersja"));
    expect(await screen.findByRole("option", { name: /^v3 A/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /^v3 C/ })).not.toBeInTheDocument();
  });

  it("never shows, chooses or compares a discarded variant named in an address (FR-009)", async () => {
    await signIn(PERSON_IDS.tomasz);
    const v3c = await startVariant(formulaId("KN-07"), versionId("KN-07", "2"));
    await discardVersion(v3c.id);
    await signOut();
    const page = renderApp(`/formulas/${formulaId("KN-07")}?version=${v3c.id}`, { as: PERSON_IDS.tomasz });
    expect(await screen.findByRole("table", { name: "Skład receptury KN-07 v3 A" })).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Historia wersji v3 C" })).not.toBeInTheDocument();
    page.unmount();
    renderApp(`/formulas/${formulaId("KN-07")}/compare?left=${v3c.id}&right=${versionId("KN-07", "2")}`, { as: PERSON_IDS.tomasz });
    expect(await screen.findByText("Nie ma czego porównać")).toBeInTheDocument();
  });

  it("marks a discarded source in another variant's history", async () => {
    await signIn(PERSON_IDS.kamil);
    const v1b = await startVariant(formulaId("TN-03"), versionId("TN-03", "1A"));
    await discardVersion(versionId("TN-03", "1A"));
    await signOut();
    renderApp(`/formulas/${formulaId("TN-03")}?version=${v1b.id}`, { as: PERSON_IDS.kamil });
    const history = await screen.findByRole("table", { name: "Historia wersji v1 B" });
    expect(within(history).getAllByRole("row")[1]).toHaveTextContent(/UtworzonyKamil Dudaz v1 A \(odrzucony\)$/);
    expect(rowOf(await versions(), "v1 A")).toHaveTextContent("Odrzucony");
  });

  it("discards TN-03 with its only version and leaves for the formula list", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("TN-03")}`, { as: PERSON_IDS.kamil });
    await u.click(await within(await section()).findByRole("button", { name: "Odrzuć wariant" }));
    const confirm = await alertDialog("Odrzucić v1 A?");
    expect(confirm).toHaveTextContent("Receptura TN-03 zniknie z listy, bo nie ma innej wersji. Numeru TN-03 nie będzie można użyć ponownie.");
    await u.click(within(confirm).getByRole("button", { name: "Odrzuć wariant" }));
    expect(await screen.findByText("Odrzucono recepturę TN-03")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Receptury" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("link", { name: "TN-03" })).not.toBeInTheDocument());
  });

  it("offers no discard of a submitted variant or of someone else's draft", async () => {
    const view = renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3B")}`, { as: PERSON_IDS.kamil });
    await within(await section()).findByRole("button", { name: "Wycofaj" });
    expect(screen.queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
    view.unmount();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3A")}`, { as: PERSON_IDS.anna });
    await within(await section()).findByRole("button", { name: "Przejmij wariant" });
    expect(screen.queryByRole("button", { name: "Odrzuć wariant" })).not.toBeInTheDocument();
  });
});

describe("copying a formula (US-3)", () => {
  it("copies KN-07 v3 B into KN-20 and opens it", async () => {
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}?version=${versionId("KN-07", "3B")}`, { as: PERSON_IDS.tomasz });
    await within(await section()).findByText(/^v3 B · Kamil Duda/);
    await u.click(within(await screen.findByRole("region", { name: "Wersje" })).getByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    expect(copy).toHaveTextContent("Kopia: KN-07 v3 B");
    expect(within(copy).getByLabelText("Nazwa")).toHaveValue("Kopia – Krem nawilżający 50 ml");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "kn-20");
    await u.clear(within(copy).getByLabelText("Nazwa"));
    await u.type(within(copy).getByLabelText("Nazwa"), "Krem nawilżający – próba");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await screen.findByText("Utworzono recepturę KN-20")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "KN-20 Krem nawilżający – próba" })).toBeInTheDocument();
    expect(await within(await section()).findByText("v1 A · autor: Tomasz Wróbel")).toBeInTheDocument();
    const history = await screen.findByRole("table", { name: "Historia wersji v1 A" });
    expect(within(history).getAllByRole("row")[1]).toHaveTextContent(/SkopiowanaTomasz Wróbelz KN-07 v3 B$/);
    const codes = async (id: string) => (await getComposition(id)).phases.flatMap((p) => p.lines.map((l) => [p.phaseLetterCode, l.rawMaterial.rawMaterialCode, l.lineSharePct]));
    const kn20 = store.formulas.find((f) => f.formulaNum === "KN-20")!;
    expect(await codes(kn20.versions[0]!.id)).toEqual(await codes(versionId("KN-07", "3B")));
  });

  it("shows a number in use or reserved at its field and keeps the dialog open", async () => {
    await signIn(PERSON_IDS.kamil);
    await discardVersion(versionId("TN-03", "1A"));
    await signOut();
    const u = userEvent.setup();
    renderApp(`/formulas/${formulaId("KN-07")}`, { as: PERSON_IDS.anna });
    await u.click(await screen.findByRole("button", { name: "Kopiuj recepturę" }));
    const copy = await dialog("Kopiuj recepturę");
    await u.type(within(copy).getByLabelText("Numer nowej receptury"), "TN-03");
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await within(copy).findAllByText("Numer TN-03 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.")).not.toHaveLength(0);
    expect(within(copy).getByLabelText("Numer nowej receptury")).toHaveAttribute("aria-invalid", "true");
    await u.clear(within(copy).getByLabelText("Numer nowej receptury"));
    await u.click(within(copy).getByRole("button", { name: "Kopiuj recepturę" }));
    expect(await within(copy).findAllByText("Podaj numer receptury")).not.toHaveLength(0);
  });

  it("offers no copy to regulatory, the head of R&D or marketing", async () => {
    for (const person of [PERSON_IDS.ewa, PERSON_IDS.piotr, PERSON_IDS.julia]) {
      const view = renderApp(`/formulas/${formulaId("KN-07")}`, { as: person });
      await versions();
      expect(screen.queryByRole("button", { name: "Kopiuj recepturę" })).not.toBeInTheDocument();
      view.unmount();
    }
  });
});
