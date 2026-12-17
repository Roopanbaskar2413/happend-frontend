import { screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import * as authApi from "../../api/auth.js";
import { renderWithAuth } from "../../test/renderWithAuth.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

vi.mock("../../api/auth.js", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
}));

function LoginStub() {
  const location = useLocation();
  return <p>Login page, back to {location.state?.from}</p>;
}

function routes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginStub />} />
      <Route
        path="/trips"
        element={
          <ProtectedRoute>
            <p>My trips</p>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

describe("ProtectedRoute", () => {
  it("sends a signed-out visitor to login and remembers where they were going", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(null);
    renderWithAuth(routes(), { route: "/trips" });
    expect(await screen.findByText("Login page, back to /trips")).toBeInTheDocument();
    expect(screen.queryByText("My trips")).not.toBeInTheDocument();
  });

  it("shows the page to a signed-in user", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue({ id: 1, email: "a@b.co" });
    renderWithAuth(routes(), { route: "/trips" });
    expect(await screen.findByText("My trips")).toBeInTheDocument();
  });
});
