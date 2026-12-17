// FastAPI sends `detail` as a string for HTTPException, but as a list of
// {loc, msg, type} objects for request-validation errors (422). Passing that
// list straight to `new Error()` showed users "[object Object]".
export function detailToMessage(detail, fallback) {
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const msgs = detail
      .map((d) => (d && typeof d.msg === "string" ? d.msg.replace(/^Value error, /, "") : null))
      .filter(Boolean);
    if (msgs.length > 0) return [...new Set(msgs)].join(" ");
  }
  return fallback;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}
