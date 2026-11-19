// Parses TRUST_PROXY into a hop count for app.set("trust proxy", n).
// Unset/empty -> undefined (leave Express's default: trust nothing).
// Only integer hop counts are accepted: "true" would trust any
// X-Forwarded-For value and let clients pick their own rate-limit key.
export const parseTrustProxy = (value) => {
  if (value === undefined) return undefined;
  const trimmed = String(value).trim();
  if (trimmed === "") return undefined;
  if (!/^\d+$/.test(trimmed)) {
    throw new Error("TRUST_PROXY must be a non-negative integer hop count");
  }
  return Number(trimmed);
};
