import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App.jsx";

vi.mock("./api/auth.js", () => ({
  getMe: vi.fn().mockResolvedValue(null),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
  resendVerification: vi.fn(),
}));

// Smoke tests for the router setup after the React Router 7 upgrade.
describe("App routing", () => {
  it("shows the 404 page for an unknown path", async () => {
    window.history.pushState({}, "", "/no-such-page");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("sends a signed-out visitor from My trips to the login page", async () => {
    window.history.pushState({}, "", "/trips");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Log in" })).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });
});
