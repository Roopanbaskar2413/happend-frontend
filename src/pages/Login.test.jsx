import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth.js";
import { ApiError } from "../api/errors.js";
import { renderWithAuth } from "../test/renderWithAuth.jsx";
import Login from "./Login.jsx";

vi.mock("../api/auth.js", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
}));

beforeEach(() => vi.mocked(authApi.getMe).mockResolvedValue(null));

function renderLogin() {
  renderWithAuth(
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/trips" element={<p>Trips page</p>} />
    </Routes>,
    { route: "/login" }
  );
}

async function submit(email, password) {
  await userEvent.type(screen.getByLabelText("Email"), email);
  await userEvent.type(screen.getByLabelText("Password"), password);
  await userEvent.click(screen.getByRole("button", { name: "Log in" }));
}

describe("Login", () => {
  it("goes to My trips after a successful login", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ id: 1, email: "a@b.co" });
    renderLogin();
    await submit("a@b.co", "secret123");
    expect(await screen.findByText("Trips page")).toBeInTheDocument();
    expect(authApi.login).toHaveBeenCalledWith("a@b.co", "secret123");
  });

  it("shows the server's message on a wrong password", async () => {
    vi.mocked(authApi.login).mockRejectedValue(new ApiError("incorrect email or password", 401));
    renderLogin();
    await submit("a@b.co", "wrong");
    expect(await screen.findByText("incorrect email or password")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log in" })).toBeEnabled();
  });
});
