import { API_BASE_URL as BASE_URL } from "./config.js";
import { ApiError, detailToMessage } from "./errors.js";

// Mirrors the backend's limits (app/routers/guide.py), so the UI can stop a
// message before it's sent instead of after a round-trip.
export const GUIDE_MAX_MESSAGE_CHARS = 2000;
export const GUIDE_HOURLY_LIMIT = 30;

export class GuideError extends ApiError {
  // kind: "auth" | "rate_limit" | "too_long" | "invalid" | "unavailable" | "unknown"
  constructor(message, status, kind) {
    super(message, status);
    this.name = "GuideError";
    this.kind = kind;
  }
}

export function guideErrorFor(status, body = {}) {
  if (status === 401) {
    return new GuideError("Sign in to chat with the AI guide.", status, "auth");
  }
  if (status === 429) {
    return new GuideError(
      `You've used all ${GUIDE_HOURLY_LIMIT} guide messages for this hour. Give it a little while and try again.`,
      status,
      "rate_limit"
    );
  }
  if (status === 413) {
    return new GuideError(
      detailToMessage(body.detail, "That's too much for the guide to read. Try a shorter message."),
      status,
      "too_long"
    );
  }
  if (status === 422) {
    return new GuideError(
      detailToMessage(body.detail, "The guide couldn't read that request."),
      status,
      "invalid"
    );
  }
  if (status === 503) {
    return new GuideError("The AI guide isn't available right now. Please try again later.", status, "unavailable");
  }
  return new GuideError(detailToMessage(body.detail, `The guide hit a problem (${status}).`), status, "unknown");
}

export async function chatWithGuide({ city, day, contents }) {
  const res = await fetch(`${BASE_URL}/guide/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ city, day, contents }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw guideErrorFor(res.status, body);
  }
  return res.json();
}
