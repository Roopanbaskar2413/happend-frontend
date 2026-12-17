// Links in an itinerary come from saved plans, the catalog and the AI guide,
// so they are data, not code. React 18 still renders `javascript:` URLs in
// href (it only warns), which would run script on click. Only absolute
// http(s) URLs are allowed out; anything else is dropped.
export function safeHref(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  return parsed.href;
}
