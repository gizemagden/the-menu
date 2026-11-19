import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { startTestDb, stopTestDb, clearTestDb } from "./helpers/db.js";
import { RefreshToken } from "../src/models/refreshToken.model.js";
import {
  GRACE_MS,
  issueRefreshToken,
  rotateRefreshToken,
  rotateRefreshTokenDetailed,
  revokeFamilyByToken,
} from "../src/services/refreshToken.service.js";

const KEYS = ["JWT_ACCESS_SECRET", "JWT_ISSUER", "JWT_AUDIENCE"];
let saved;

const sha256 = (s) => createHash("sha256").update(s).digest("hex");
const userId = () => new mongoose.Types.ObjectId().toString();

before(async () => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
  await startTestDb();
  await RefreshToken.init();
});

after(async () => {
  await stopTestDb();
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

beforeEach(async () => {
  await clearTestDb();
});

test("issue stores only a sha256 hash, never the raw token", async () => {
  const uid = userId();
  const { token, familyId } = await issueRefreshToken(uid);

  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.ok(familyId);

  const docs = await RefreshToken.find({}).lean();
  assert.equal(docs.length, 1);
  const doc = docs[0];
  assert.equal(doc.tokenHash, sha256(token));
  assert.equal(doc.userId.toString(), uid);
  assert.equal(doc.familyId, familyId);
  assert.equal(doc.usedAt, null);
  assert.equal(doc.revokedAt, null);
  assert.ok(!JSON.stringify(doc).includes(token), "raw token must not be persisted");

  const ttl = doc.expiresAt.getTime() - Date.now();
  assert.ok(ttl > 604800000 - 60_000 && ttl <= 604800000, `unexpected ttl ${ttl}`);
});

test("rotate returns a new token in the same family and marks the old one used", async () => {
  const uid = userId();
  const first = await issueRefreshToken(uid);

  const rotated = await rotateRefreshToken(first.token);
  assert.ok(rotated);
  assert.equal(rotated.userId, uid);
  assert.equal(rotated.familyId, first.familyId);
  assert.notEqual(rotated.token, first.token);

  const oldDoc = await RefreshToken.findOne({ tokenHash: sha256(first.token) }).lean();
  assert.ok(oldDoc.usedAt instanceof Date);

  const newDoc = await RefreshToken.findOne({ tokenHash: sha256(rotated.token) }).lean();
  assert.equal(newDoc.familyId, first.familyId);
  assert.equal(newDoc.usedAt, null);
  const ttl = newDoc.expiresAt.getTime() - Date.now();
  assert.ok(ttl > 604800000 - 60_000 && ttl <= 604800000, `unexpected ttl ${ttl}`);
});

test("rotate returns null for unknown or expired tokens", async () => {
  assert.equal(await rotateRefreshToken("not-a-real-token"), null);

  const { token } = await issueRefreshToken(userId());
  await RefreshToken.updateOne(
    { tokenHash: sha256(token) },
    { expiresAt: new Date(Date.now() - 1000) },
  );
  assert.equal(await rotateRefreshToken(token), null);
});

test("reusing a used token after the grace window revokes the whole family", async () => {
  const first = await issueRefreshToken(userId());
  const second = await rotateRefreshToken(first.token);
  assert.ok(second);

  await RefreshToken.updateOne(
    { tokenHash: sha256(first.token) },
    { usedAt: new Date(Date.now() - GRACE_MS - 1000) },
  );

  assert.equal(await rotateRefreshToken(first.token), null);

  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  assert.equal(family.length, 2);
  for (const doc of family) assert.ok(doc.revokedAt instanceof Date);

  assert.equal(await rotateRefreshToken(second.token), null);
});

test("reusing a used token inside the grace window returns null without revoking the family", async () => {
  const first = await issueRefreshToken(userId());
  const second = await rotateRefreshToken(first.token);
  assert.ok(second);

  assert.equal(await rotateRefreshToken(first.token), null);

  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  for (const doc of family) assert.equal(doc.revokedAt, null);

  const third = await rotateRefreshToken(second.token);
  assert.ok(third);
  assert.equal(third.familyId, first.familyId);
});

test("revokeFamilyByToken revokes all tokens in the family", async () => {
  const first = await issueRefreshToken(userId());
  const second = await rotateRefreshToken(first.token);
  const other = await issueRefreshToken(userId());

  await revokeFamilyByToken(second.token);

  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  assert.equal(family.length, 2);
  for (const doc of family) assert.ok(doc.revokedAt instanceof Date);

  const otherDoc = await RefreshToken.findOne({ familyId: other.familyId }).lean();
  assert.equal(otherDoc.revokedAt, null);

  // Unknown token is a no-op, not an error.
  await revokeFamilyByToken("not-a-real-token");
});

test("rotate returns null for a revoked token", async () => {
  const { token } = await issueRefreshToken(userId());
  await revokeFamilyByToken(token);
  assert.equal(await rotateRefreshToken(token), null);
});

test("concurrent rotations of the same token yield exactly one new token", async () => {
  const { token, familyId } = await issueRefreshToken(userId());

  const results = await Promise.all([
    rotateRefreshToken(token),
    rotateRefreshToken(token),
    rotateRefreshToken(token),
  ]);
  const winners = results.filter((r) => r !== null);
  assert.equal(winners.length, 1);

  const family = await RefreshToken.find({ familyId }).lean();
  assert.equal(family.length, 2);
  for (const doc of family) assert.equal(doc.revokedAt, null);
});

test("a token rotated during a concurrent reuse revocation is revoked too", async () => {
  for (let i = 0; i < 20; i++) {
    const first = await issueRefreshToken(userId());
    const second = await rotateRefreshToken(first.token);
    assert.ok(second);
    await RefreshToken.updateOne(
      { tokenHash: sha256(first.token) },
      { usedAt: new Date(Date.now() - GRACE_MS - 1000) },
    );

    const [thief, replay] = await Promise.all([
      rotateRefreshToken(second.token),
      rotateRefreshToken(first.token),
    ]);
    assert.equal(replay, null);

    const family = await RefreshToken.find({ familyId: first.familyId }).lean();
    for (const doc of family) {
      assert.ok(doc.revokedAt instanceof Date, `iteration ${i}: live doc left in revoked family`);
    }
    if (thief) assert.equal(await rotateRefreshToken(thief.token), null);
  }
});

test("a token inserted after a reuse revocation's updateMany is revoked (forced interleaving)", async () => {
  const first = await issueRefreshToken(userId());
  const second = await rotateRefreshToken(first.token);
  await RefreshToken.updateOne(
    { tokenHash: sha256(first.token) },
    { usedAt: new Date(Date.now() - GRACE_MS - 1000) },
  );

  // Hold the thief's insert of C until the replay has run its family updateMany.
  let releaseInsert;
  const revoked = new Promise((resolve) => (releaseInsert = resolve));
  const originalCreate = RefreshToken.create;
  const originalUpdateMany = RefreshToken.updateMany;
  RefreshToken.create = async function (...args) {
    await revoked;
    return originalCreate.apply(this, args);
  };
  RefreshToken.updateMany = function (...args) {
    const query = originalUpdateMany.apply(this, args);
    const exec = query.exec.bind(query);
    query.exec = async (...e) => {
      const res = await exec(...e);
      releaseInsert();
      return res;
    };
    return query;
  };

  let thief;
  let replay;
  try {
    [thief, replay] = await Promise.all([
      rotateRefreshToken(second.token),
      rotateRefreshToken(first.token),
    ]);
  } finally {
    RefreshToken.create = originalCreate;
    RefreshToken.updateMany = originalUpdateMany;
  }

  assert.equal(replay, null);
  assert.equal(thief, null);
  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  assert.equal(family.length, 3);
  for (const doc of family) assert.ok(doc.revokedAt instanceof Date, "live doc left in revoked family");
});

// --- rotateRefreshTokenDetailed ---

test("detailed rotate returns status ok with the new token", async () => {
  const uid = userId();
  const first = await issueRefreshToken(uid);
  const result = await rotateRefreshTokenDetailed(first.token);
  assert.equal(result.status, "ok");
  assert.equal(result.userId, uid);
  assert.equal(result.familyId, first.familyId);
  assert.match(result.token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(result.token, first.token);
});

test("detailed rotate returns invalid for unknown, empty, non-string, expired and revoked tokens", async () => {
  for (const bad of ["not-a-real-token", "", undefined, { $ne: null }]) {
    assert.deepEqual(await rotateRefreshTokenDetailed(bad), { status: "invalid" });
  }
  const expired = await issueRefreshToken(userId());
  await RefreshToken.updateOne(
    { tokenHash: sha256(expired.token) },
    { expiresAt: new Date(Date.now() - 1000) },
  );
  assert.deepEqual(await rotateRefreshTokenDetailed(expired.token), { status: "invalid" });

  const revoked = await issueRefreshToken(userId());
  await revokeFamilyByToken(revoked.token);
  assert.deepEqual(await rotateRefreshTokenDetailed(revoked.token), { status: "invalid" });
});

test("detailed rotate returns grace for a used token inside the window and keeps the family", async () => {
  const first = await issueRefreshToken(userId());
  assert.equal((await rotateRefreshTokenDetailed(first.token)).status, "ok");
  assert.deepEqual(await rotateRefreshTokenDetailed(first.token), { status: "grace" });
  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  for (const doc of family) assert.equal(doc.revokedAt, null);
});

test("detailed rotate returns reuse after the grace window and revokes the family", async () => {
  const first = await issueRefreshToken(userId());
  const second = await rotateRefreshTokenDetailed(first.token);
  await RefreshToken.updateOne(
    { tokenHash: sha256(first.token) },
    { usedAt: new Date(Date.now() - GRACE_MS - 1000) },
  );
  assert.deepEqual(await rotateRefreshTokenDetailed(first.token), { status: "reuse" });
  const family = await RefreshToken.find({ familyId: first.familyId }).lean();
  for (const doc of family) assert.ok(doc.revokedAt instanceof Date);
  assert.deepEqual(await rotateRefreshTokenDetailed(second.token), { status: "invalid" });
});

test("detailed rotate: parallel calls give exactly one ok and the rest grace", async () => {
  const { token } = await issueRefreshToken(userId());
  const results = await Promise.all([
    rotateRefreshTokenDetailed(token),
    rotateRefreshTokenDetailed(token),
    rotateRefreshTokenDetailed(token),
  ]);
  const statuses = results.map((r) => r.status).sort();
  assert.deepEqual(statuses, ["grace", "grace", "ok"]);
});

test("issue with an explicit familyId keeps that family", async () => {
  const { token, familyId } = await issueRefreshToken(userId(), "fam-123");
  assert.equal(familyId, "fam-123");
  const doc = await RefreshToken.findOne({ tokenHash: sha256(token) }).lean();
  assert.equal(doc.familyId, "fam-123");
});
