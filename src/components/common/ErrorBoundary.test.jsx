import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Link, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import RouteErrorBoundary, { ErrorBoundary } from "./ErrorBoundary.jsx";

// React and jsdom both report a caught render error to the console; that
// noise is expected here, so silence it.
const swallow = (e) => e.preventDefault();
beforeAll(() => window.addEventListener("error", swallow));
afterAll(() => window.removeEventListener("error", swallow));

let shouldThrow = true;
function Bomb() {
  if (shouldThrow) throw new Error("boom");
  return <p>All good</p>;
}

describe("ErrorBoundary", () => {
  it("shows a recovery screen instead of a blank page", () => {
    shouldThrow = true;
    const onError = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary onError={onError}>
        <Bomb />
      </ErrorBoundary>
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: "boom" }), expect.anything());
  });

  it("'Try again' renders the page again", async () => {
    shouldThrow = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary onError={() => {}}>
        <Bomb />
      </ErrorBoundary>
    );
    shouldThrow = false;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("All good")).toBeInTheDocument();
  });

  it("renders children when nothing throws", () => {
    shouldThrow = false;
    render(
      <ErrorBoundary>
        <Bomb />
      </ErrorBoundary>
    );
    expect(screen.getByText("All good")).toBeInTheDocument();
  });
});

describe("RouteErrorBoundary", () => {
  it("clears the error when the user moves to another page", async () => {
    shouldThrow = true;
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={["/broken"]}>
        <Link to="/fine">go</Link>
        <RouteErrorBoundary>
          <Routes>
            <Route path="/broken" element={<Bomb />} />
            <Route path="/fine" element={<p>Fine page</p>} />
          </Routes>
        </RouteErrorBoundary>
      </MemoryRouter>
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "go" }));
    expect(await screen.findByText("Fine page")).toBeInTheDocument();
  });
});
