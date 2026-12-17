import { afterEach, describe, expect, it, vi } from "vitest";
import { chatWithGuide, GuideError, guideErrorFor, GUIDE_MAX_MESSAGE_CHARS } from "./guide.js";

function mockFetch(status, body) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => (body === undefined ? Promise.reject(new Error("no body")) : Promise.resolve(body)),
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("guideErrorFor", () => {
  it("401 asks the user to sign in", () => {
    const err = guideErrorFor(401, { detail: "Sign in to chat with the AI guide." });
    expect(err).toBeInstanceOf(GuideError);
    expect(err.kind).toBe("auth");
    expect(err.status).toBe(401);
  });

  it("429 explains the hourly limit", () => {
    const err = guideErrorFor(429, { error: "Rate limit exceeded: 30 per 1 hour" });
    expect(err.kind).toBe("rate_limit");
    expect(err.message).toMatch(/30 guide messages for this hour/);
  });

  it("413 shows the server's reason", () => {
    const err = guideErrorFor(413, { detail: "That message is too long. Keep it under 2000 characters." });
    expect(err.kind).toBe("too_long");
    expect(err.message).toBe("That message is too long. Keep it under 2000 characters.");
  });

  it("422 shows validation messages as text", () => {
    const err = guideErrorFor(422, { detail: [{ loc: ["body", "city"], msg: "Field required" }] });
    expect(err.kind).toBe("invalid");
    expect(err.message).toBe("Field required");
  });

  it("503 says the guide is unavailable", () => {
    expect(guideErrorFor(503, {}).kind).toBe("unavailable");
  });

  it("anything else is unknown", () => {
    const err = guideErrorFor(500, {});
    expect(err.kind).toBe("unknown");
    expect(err.message).toMatch(/500/);
  });
});

describe("chatWithGuide", () => {
  const args = { city: "pondicherry", day: { weekday: 0, items: [] }, contents: [] };

  it("posts the conversation with cookies and returns the reply", async () => {
    const fetchMock = mockFetch(200, { reply: "Hi!", contents: [] });
    await expect(chatWithGuide(args)).resolves.toEqual({ reply: "Hi!", contents: [] });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/guide/chat");
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("include");
    expect(JSON.parse(init.body)).toEqual(args);
  });

  it.each([
    [401, "auth"],
    [429, "rate_limit"],
    [413, "too_long"],
    [422, "invalid"],
  ])("throws a GuideError for %i", async (status, kind) => {
    mockFetch(status, { detail: "nope" });
    await expect(chatWithGuide(args)).rejects.toMatchObject({ name: "GuideError", kind, status });
  });

  it("copes with an error response that has no JSON body", async () => {
    mockFetch(502, undefined);
    await expect(chatWithGuide(args)).rejects.toMatchObject({ kind: "unknown", status: 502 });
  });

  it("matches the backend message limit", () => {
    expect(GUIDE_MAX_MESSAGE_CHARS).toBe(2000);
  });
});
