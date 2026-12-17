import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth.js";
import { ApiError, detailToMessage } from "../api/errors.js";
import * as plansApi from "../api/savedPlans.js";
import { renderWithAuth } from "../test/renderWithAuth.jsx";
import MyTrips from "./MyTrips.jsx";

vi.mock("../api/auth.js", () => ({
  getMe: vi.fn(),
  login: vi.fn(),
  signup: vi.fn(),
  logout: vi.fn(),
  verifyEmail: vi.fn(),
}));
vi.mock("../api/memories.js", () => ({ getMemories: vi.fn().mockResolvedValue([]) }));
vi.mock("../api/savedPlans.js", () => ({
  approveEdit: vi.fn(),
  deleteSavedPlan: vi.fn(),
  denyEdit: vi.fn(),
  getSavedPlan: vi.fn(),
  getSavedPlans: vi.fn(),
  getSharedWithMe: vi.fn(),
  listShares: vi.fn(),
  requestEdit: vi.fn(),
  revokeShare: vi.fn(),
  sharePlan: vi.fn(),
  updatePlanStatus: vi.fn(),
}));

const PLAN = {
  id: "p1",
  city: "pondicherry",
  arrival_date: "2027-01-10",
  departure_date: "2027-01-11",
  status: "planned",
  reminder_sent_at: null,
};

beforeEach(() => {
  vi.mocked(authApi.getMe).mockResolvedValue({ id: 1, email: "roopan@example.com" });
  vi.mocked(plansApi.getSavedPlans).mockResolvedValue([PLAN]);
  vi.mocked(plansApi.getSharedWithMe).mockResolvedValue([]);
});

async function openSharePanel() {
  renderWithAuth(<MyTrips />, { route: "/trips" });
  await userEvent.click(await screen.findByRole("button", { name: "Share" }));
  return screen.getByText("Share this trip").closest(".share-panel");
}

describe("MyTrips sharing", () => {
  it("shares a trip view-only and lists the friend", async () => {
    vi.mocked(plansApi.listShares)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { id: "s1", shared_with_email: "friend@example.com", role: "viewer", edit_requested: false },
      ]);
    vi.mocked(plansApi.sharePlan).mockResolvedValue({});
    const panel = await openSharePanel();
    expect(await within(panel).findByText("Not shared with anyone yet.")).toBeInTheDocument();

    await userEvent.type(within(panel).getByPlaceholderText("friend@example.com"), "friend@example.com");
    await userEvent.click(within(panel).getByRole("button", { name: "Share" }));

    expect(plansApi.sharePlan).toHaveBeenCalledWith("p1", "friend@example.com");
    expect(await within(panel).findByText("friend@example.com")).toBeInTheDocument();
    expect(within(panel).getByText("View only")).toBeInTheDocument();
  });

  it("removes a share", async () => {
    vi.mocked(plansApi.listShares)
      .mockResolvedValueOnce([{ id: "s1", shared_with_email: "friend@example.com", role: "viewer" }])
      .mockResolvedValueOnce([]);
    vi.mocked(plansApi.revokeShare).mockResolvedValue({});
    const panel = await openSharePanel();
    await userEvent.click(await within(panel).findByRole("button", { name: "Remove" }));
    expect(plansApi.revokeShare).toHaveBeenCalledWith("p1", "s1");
    expect(await within(panel).findByText("Not shared with anyone yet.")).toBeInTheDocument();
  });

  it("shows the API's validation message, not [object Object]", async () => {
    vi.mocked(plansApi.listShares).mockResolvedValue([]);
    // The exact 422 body the backend returns for a bad address.
    const detail = [
      { type: "value_error", loc: ["body", "email"], msg: "value is not a valid email address: An email address must have an @-sign." },
    ];
    vi.mocked(plansApi.sharePlan).mockRejectedValue(new ApiError(detailToMessage(detail, "x"), 422));
    const panel = await openSharePanel();
    await userEvent.type(within(panel).getByPlaceholderText("friend@example.com"), "a@b.co");
    await userEvent.click(within(panel).getByRole("button", { name: "Share" }));
    await waitFor(() =>
      expect(within(panel).getByText(/not a valid email address: An email address must have an @-sign/)).toBeInTheDocument()
    );
    expect(screen.queryByText(/object Object/)).toBeNull();
  });

  it("lists trips shared with the user, with who shared them", async () => {
    vi.mocked(plansApi.getSharedWithMe).mockResolvedValue([
      { ...PLAN, id: "p2", owner_email: "owner@example.com", role: "viewer", edit_requested: false },
    ]);
    renderWithAuth(<MyTrips />, { route: "/trips" });
    expect(await screen.findByText("Shared with me")).toBeInTheDocument();
    expect(screen.getByText(/From owner@example.com · View only/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request edit access" })).toBeInTheDocument();
  });
});
