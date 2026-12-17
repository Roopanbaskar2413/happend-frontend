import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../../api/auth.js";
import { renderWithAuth } from "../../test/renderWithAuth.jsx";
import GuideSignIn from "./GuideSignIn.jsx";

vi.mock("../../api/auth.js", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(authApi.getMe).mockResolvedValue(null);
});

describe("GuideSignIn", () => {
  it("logs in with the typed email and password", async () => {
    vi.mocked(authApi.login).mockResolvedValue({ id: 1, email: "a@b.co" });
    renderWithAuth(<GuideSignIn />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in & chat" }));
    await waitFor(() => expect(authApi.login).toHaveBeenCalledWith("a@b.co", "secret123"));
    expect(authApi.signup).not.toHaveBeenCalled();
  });

  it("can switch to sign up, which needs an 8+ character password", async () => {
    vi.mocked(authApi.signup).mockResolvedValue({ id: 2, email: "new@b.co" });
    renderWithAuth(<GuideSignIn />);
    await userEvent.click(screen.getByRole("tab", { name: "Sign up" }));
    expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "8");
    await userEvent.type(screen.getByLabelText("Email"), "new@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "longenough");
    await userEvent.click(screen.getByRole("button", { name: "Sign up & chat" }));
    await waitFor(() => expect(authApi.signup).toHaveBeenCalledWith("new@b.co", "longenough"));
  });

  it("shows the server's reason when sign-in fails", async () => {
    vi.mocked(authApi.login).mockRejectedValue(new Error("Incorrect email or password"));
    renderWithAuth(<GuideSignIn />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.co");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Log in & chat" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password");
  });

  it("can show a custom message", () => {
    renderWithAuth(<GuideSignIn message="Your session ended." />);
    expect(screen.getByText("Your session ended.")).toBeInTheDocument();
  });
});
