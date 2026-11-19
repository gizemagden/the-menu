const DEFAULT_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173";

// Reads process.env on every call (dotenv.config() runs after imports).
export const getAuthConfig = () => {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_ACCESS_SECRET must be set and at least 32 bytes long");
  }
  const issuer = process.env.JWT_ISSUER;
  if (!issuer) throw new Error("JWT_ISSUER must be set");
  const audience = process.env.JWT_AUDIENCE;
  if (!audience) throw new Error("JWT_AUDIENCE must be set");

  return {
    accessSecret: new TextEncoder().encode(secret),
    issuer,
    audience,
    accessTtlSeconds: 900,
    refreshTtlMs: 7 * 24 * 60 * 60 * 1000,
    allowedOrigins: (process.env.ALLOWED_ORIGINS || DEFAULT_ORIGINS)
      .split(",")
      .map((o) => o.trim())
      .filter(Boolean),
    isProduction: process.env.NODE_ENV === "production",
  };
};
