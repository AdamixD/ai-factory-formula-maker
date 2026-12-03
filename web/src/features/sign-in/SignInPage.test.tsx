import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "@/mocks/node";
import { renderApp } from "@/test/render";

/** The page header with the person top right (the sidebar's footer shows the person too). */
const header = () => {
  const element = document.querySelector<HTMLElement>("header");
  if (!element) throw new Error("no header");
  return element;
};

// The start screen (US-01 US1): "Zaloguj się", then a sample person; the person and the role
// are shown in the shell afterwards.
describe("SignInPage", () => {
  it("sends a person without a session to the start screen", async () => {
    renderApp("/formulas");
    expect(await screen.findByRole("button", { name: "Zaloguj się" })).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Receptury" })).not.toBeInTheDocument();
  });

  it("signs Tomasz Wróbel in and opens the formula list", async () => {
    const user = userEvent.setup();
    renderApp("/sign-in");
    await user.click(await screen.findByRole("button", { name: "Zaloguj się" }));
    const people = await screen.findByRole("list", { name: "Osoby" });
    expect(within(people).getAllByRole("button")).toHaveLength(7);
    await user.click(within(people).getByRole("button", { name: /Tomasz Wróbel/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "Receptury" })).toBeInTheDocument();
    expect(within(header()).getByRole("button", { name: /Tomasz Wróbel.*Technolog/ })).toBeInTheDocument();
  });

  it("opens the requested page after sign-in", async () => {
    const user = userEvent.setup();
    renderApp("/formulas/KN-07");
    await user.click(await screen.findByRole("button", { name: "Zaloguj się" }));
    await user.click(await screen.findByRole("button", { name: /Ewa Lis/ }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1, name: "KN-07 Krem nawilżający 50 ml" })).toBeInTheDocument());
  });

  it("keeps a failed sign-in on the card until the next attempt", async () => {
    server.use(http.post("/api/session", () => HttpResponse.json({ message: "down" }, { status: 503 })));
    const user = userEvent.setup();
    renderApp("/sign-in");
    await user.click(await screen.findByRole("button", { name: "Zaloguj się" }));
    await user.click(await screen.findByRole("button", { name: /Anna Kowal/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nie udało się zalogować");
    expect(screen.getByRole("button", { name: /Anna Kowal/ })).toBeEnabled();
  });

  it("offers a retry when the session cannot be checked", async () => {
    let calls = 0;
    server.use(
      http.get("/api/me", () => {
        calls += 1;
        return calls === 1 ? HttpResponse.json({ message: "down" }, { status: 503 }) : HttpResponse.json({ message: "Sign in first" }, { status: 401 });
      }),
    );
    const user = userEvent.setup();
    renderApp("/formulas");
    expect(await screen.findByText("Nie udało się sprawdzić, kto jest zalogowany.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Spróbuj ponownie" }));
    expect(await screen.findByRole("button", { name: "Zaloguj się" })).toBeInTheDocument();
  });
});
