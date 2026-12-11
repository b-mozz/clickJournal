
// Only same-origin paths survive; anything else lands on /map.
const DEFAULT = "/map";

export function safeCallbackUrl(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/")) {
    return DEFAULT;
  }

  if (raw.startsWith("//") || raw.startsWith("/\\")) {
    return DEFAULT;
  }

  if (/[\u0000-\u001F\u007F\\]/.test(raw)) {
    return DEFAULT;
  }

  return raw;
}
