import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth.js";
import * as guideApi from "../api/guide.js";
import { renderWithAuth } from "../test/renderWithAuth.jsx";
import { GuideChat } from "./Itinerary.jsx";

vi.mock("../api/auth.js", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
}));

vi.mock("../api/guide.js", async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, chatWithGuide: vi.fn() };
});

const USER = { id: 1, email: "roopan@example.com", email_verified: true };

function renderGuide() {
  const itineraryRef = {
    current: {
      days: [
        {
          weekday: 2,
          items: [
            { id: "i1", kind: "place", title: "Promenade Beach", status: "planned", start: "09:00", end: "10:00" },
          ],
        },
      ],
    },
  };
  const ok = () => ({ ok: true });
  return renderWithAuth(
    <GuideChat
      city="pondicherry"
      itineraryRef={itineraryRef}
      dayIndex={0}
      catalogById={{}}
      usedPlaceIds={new Set()}
      tryAddPlace={ok}
      tryRemovePlace={ok}
      tryReorderBefore={ok}
      tryInsertPlace={ok}
      onClose={() => {}}
    />,
    { route: "/itinerary" }
  );
}

const input = () => screen.getByRole("textbox", { name: "Message the AI guide" });

beforeEach(() => {
  vi.mocked(guideApi.chatWithGuide).mockReset();
});

describe("GuideChat", () => {
  it("asks a signed-out visitor to sign in instead of showing the chat box", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(null);
    renderGuide();
    expect(await screen.findByTestId("guide-signin")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Message the AI guide" })).not.toBeInTheDocument();
  });

  it("opens the chat box once the visitor signs in, without leaving the page", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(null);
    vi.mocked(authApi.login).mockResolvedValue(USER);
    renderGuide();
    await userEvent.type(await screen.findByLabelText("Email"), USER.email);
    await userEvent.type(screen.getByLabelText("Password"), "secret123");
    await userEvent.click(screen.getByRole("button", { name: "Log in & chat" }));
    expect(await screen.findByRole("textbox", { name: "Message the AI guide" })).toBeInTheDocument();
  });

  it("sends a message and shows the guide's reply", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.mocked(guideApi.chatWithGuide).mockResolvedValue({ reply: "Try **Auroville** in the morning.", contents: [] });
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "what else?{Enter}");
    expect(await screen.findByText("Auroville")).toBeInTheDocument();
    const call = vi.mocked(guideApi.chatWithGuide).mock.calls[0][0];
    expect(call.city).toBe("pondicherry");
    expect(call.day).toEqual({
      weekday: 2,
      items: [{ id: "i1", title: "Promenade Beach", kind: "place", status: "planned", start: "09:00", end: "10:00" }],
    });
    expect(call.contents).toEqual([{ role: "user", parts: [{ text: "what else?" }] }]);
  });

  it("on 429 explains the hourly limit and gives the message back to retry", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.mocked(guideApi.chatWithGuide).mockRejectedValue(guideApi.guideErrorFor(429, {}));
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "add a cafe{Enter}");
    expect(await screen.findByRole("status")).toHaveTextContent("30 guide messages for this hour");
    expect(input()).toHaveValue("add a cafe");
    // The unanswered message isn't left in the chat history either.
    expect(screen.queryByText("add a cafe")).toBeNull();
  });

  it("does not resend the failed message twice on retry", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.mocked(guideApi.chatWithGuide)
      .mockRejectedValueOnce(guideApi.guideErrorFor(429, {}))
      .mockResolvedValueOnce({ reply: "Done", contents: [] });
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "add a cafe{Enter}");
    await screen.findByRole("status");
    await userEvent.type(input(), "{Enter}");
    await screen.findByText("Done");
    const second = vi.mocked(guideApi.chatWithGuide).mock.calls[1][0];
    expect(second.contents).toEqual([{ role: "user", parts: [{ text: "add a cafe" }] }]);
  });

  it("on 401 (session ended) shows the sign-in prompt again", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.mocked(guideApi.chatWithGuide).mockRejectedValue(guideApi.guideErrorFor(401, {}));
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "hi{Enter}");
    expect(await screen.findByText("Your session ended. Sign in again to keep chatting.")).toBeInTheDocument();
  });

  it("on 422 shows the validation message instead of [object Object]", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.mocked(guideApi.chatWithGuide).mockRejectedValue(
      guideApi.guideErrorFor(422, { detail: [{ loc: ["body", "day"], msg: "Field required" }] })
    );
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "hi{Enter}");
    expect(await screen.findByRole("status")).toHaveTextContent("Field required");
    expect(screen.queryByText(/object Object/)).toBeNull();
  });

  it("blocks a message over 2,000 characters before sending it", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    renderGuide();
    const box = await screen.findByRole("textbox", { name: "Message the AI guide" });
    await userEvent.click(box);
    await userEvent.paste("x".repeat(2001));
    expect(screen.getByText("2001/2000")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    await userEvent.type(box, "{Enter}");
    expect(guideApi.chatWithGuide).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("under 2000 characters");
  });

  it("any other failure still answers in character", async () => {
    vi.mocked(authApi.getMe).mockResolvedValue(USER);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(guideApi.chatWithGuide).mockRejectedValue(new TypeError("Failed to fetch"));
    renderGuide();
    await userEvent.type(await screen.findByRole("textbox", { name: "Message the AI guide" }), "hi{Enter}");
    await waitFor(() => expect(screen.getByText(/having a little trouble/)).toBeInTheDocument());
  });
});
