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

// Statuses: "ok" (rotated), "invalid" (unknown/expired/revoked),
// "grace" (already used inside GRACE_MS: a benign race, nothing revoked),
// "reuse" (used after GRACE_MS: the whole family has been revoked).
export const rotateRefreshTokenDetailed = async (token) => {
  if (!isTokenString(token)) return { status: "invalid" };
  const tokenHash = hashToken(token);
  const now = new Date();

  // Atomic claim: only one caller can flip usedAt from null for a given token.
  const claimed = await RefreshToken.findOneAndUpdate(
    { tokenHash, usedAt: null, revokedAt: null, expiresAt: { $gt: now } },
    { $set: { usedAt: now } },
  ).lean();

  if (claimed) {
    const userId = claimed.userId.toString();
    const { familyId } = claimed;
    const next = await issueRefreshToken(userId, familyId);
    // A concurrent reuse revocation may have run between our claim and insert;
    // if the family is revoked, the new token must not survive it.
    if (await RefreshToken.exists({ familyId, revokedAt: { $ne: null } })) {
      await revokeFamily(familyId);
      return { status: "invalid" };
    }
    return { status: "ok", userId, token: next.token, familyId };
  }

  const existing = await RefreshToken.findOne({ tokenHash }).lean();
  if (!existing?.usedAt) return { status: "invalid" };
  // Also fires for a used token that has expired but is still stored (the TTL
  // monitor removes docs later); revoking in that case is stricter, not weaker.
  if (now.getTime() - existing.usedAt.getTime() > GRACE_MS) {
    // Reuse of an already rotated token: assume theft, kill the whole family.
    await revokeFamily(existing.familyId);
    return { status: "reuse" };
  }
  // Inside the grace window, but the family was revoked (logout, reuse): the
  // session is gone, so the caller should clear the cookie.
  if (existing.revokedAt) return { status: "invalid" };
  return { status: "grace" };
};

export const rotateRefreshToken = async (token) => {
  const result = await rotateRefreshTokenDetailed(token);
  if (result.status !== "ok") return null;
  const { userId, token: next, familyId } = result;
  return { userId, token: next, familyId };
};

const MAX_REVOKE_PASSES = 5;

// Repeats the updateMany so a doc inserted between a pass and its check is caught.
const revokeFamily = async (familyId) => {
  for (let i = 0; i < MAX_REVOKE_PASSES; i++) {
    await RefreshToken.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    if (!(await RefreshToken.exists({ familyId, revokedAt: null }))) return;
  }
};

export const revokeFamilyByToken = async (token) => {
  if (!isTokenString(token)) return;
  const existing = await RefreshToken.findOne({ tokenHash: hashToken(token) }).lean();
  if (!existing) return;
  await revokeFamily(existing.familyId);
};
