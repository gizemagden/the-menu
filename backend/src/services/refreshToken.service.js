import { createHash, randomBytes, randomUUID } from "node:crypto";
import { getAuthConfig } from "../config/auth.js";
import { RefreshToken } from "../models/refreshToken.model.js";

// A used token presented again within this window is treated as a benign
// race (e.g. two tabs refreshing at once), not as theft.
export const GRACE_MS = 10_000;

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

const isTokenString = (token) => typeof token === "string" && token.length > 0;

export const issueRefreshToken = async (userId, familyId = randomUUID()) => {
  const { refreshTtlMs } = getAuthConfig();
  const token = randomBytes(32).toString("base64url");
  await RefreshToken.create({
    userId,
    tokenHash: hashToken(token),
    familyId,
    expiresAt: new Date(Date.now() + refreshTtlMs),
  });
  return { token, familyId };
};

export const rotateRefreshToken = async (token) => {
  if (!isTokenString(token)) return null;
  const tokenHash = hashToken(token);
  const now = new Date();

  // Atomic claim: only one caller can flip usedAt from null for a given token.
  const claimed = await RefreshToken.findOneAndUpdate(
    { tokenHash, usedAt: null, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { usedAt: now } },
  ).lean();

  if (claimed) {
    const userId = claimed.userId.toString();
    const next = await issueRefreshToken(userId, claimed.familyId);
    return { userId, token: next.token, familyId: next.familyId };
  }

  const existing = await RefreshToken.findOne({ tokenHash }).lean();
  if (existing?.usedAt && now.getTime() - existing.usedAt.getTime() > GRACE_MS) {
    // Reuse of an already rotated token: assume theft, kill the whole family.
    await RefreshToken.updateMany(
      { familyId: existing.familyId, revokedAt: null },
      { $set: { revokedAt: now } },
    );
  }
  return null;
};

export const revokeFamilyByToken = async (token) => {
  if (!isTokenString(token)) return;
  const existing = await RefreshToken.findOne({ tokenHash: hashToken(token) }).lean();
  if (!existing) return;
  await RefreshToken.updateMany(
    { familyId: existing.familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
};
