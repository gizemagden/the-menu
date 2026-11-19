import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import { SignJWT } from "jose";
import { createApp } from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { requireAuth } from "../src/middleware/auth.middleware.js";
import { signAccessToken } from "../src/utils/jwt.js";
import { startTestDb, stopTestDb, clearTestDb } from "./helpers/db.js";

const KEYS = ["JWT_ACCESS_SECRET", "JWT_ISSUER", "JWT_AUDIENCE"];
let saved;

const app = createApp({ loginRateLimitMax: 1000, refreshRateLimitMax: 1000 });

before(startTestDb);
after(stopTestDb);

beforeEach(async () => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
  await clearTestDb();
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const signRaw = ({ subject, iat, exp }) => {
  const now = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuer("the-menu")
    .setAudience("the-menu-web")
    .setIssuedAt(iat ?? now)
    .setExpirationTime(exp ?? now + 900)
    .sign(new TextEncoder().encode("a".repeat(32)));
};

const UNAUTH = { message: "Authentication required." };

const makeUser = () =>
  User.create({
    username: "tester",
    email: "tester@example.com",
    password: "password123",
  });

test("401 without Authorization", async () => {
  const res = await request(app).get("/api/v1/users/me");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test('401 for "Bearer" with no token', async () => {
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", "Bearer");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("401 for Basic scheme", async () => {
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", "Basic dXNlcjpwYXNz");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("401 for garbage token", async () => {
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", "Bearer not.a.jwt");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("401 for expired token", async () => {
  const user = await makeUser();
  const now = Math.floor(Date.now() / 1000);
  const token = await signRaw({
    subject: String(user._id),
    iat: now - 2000,
    exp: now - 1000,
  });
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("401 for a valid token whose sub is not an ObjectId", async () => {
  const token = await signRaw({ subject: "user-1" });
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("401 for a valid token whose user was deleted", async () => {
  const user = await makeUser();
  const token = await signAccessToken(String(user._id));
  await User.deleteMany({});
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
});

test("200 and user object for a valid token", async () => {
  const user = await makeUser();
  const token = await signAccessToken(String(user._id));
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    user: {
      id: String(user._id),
      email: "tester@example.com",
      username: "tester",
    },
  });
});

test("requireAuth alone rejects a token for a deleted user (handler not reached)", async () => {
  const user = await makeUser();
  const token = await signAccessToken(String(user._id));
  await User.deleteMany({});
  let reached = false;
  const probe = express();
  probe.get("/_t", requireAuth, (req, res) => {
    reached = true;
    res.json({});
  });
  const res = await request(probe)
    .get("/_t")
    .set("Authorization", `Bearer ${token}`);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, UNAUTH);
  assert.equal(reached, false);
});

test("500 JSON without stack when the user lookup throws", async () => {
  const user = await makeUser();
  const token = await signAccessToken(String(user._id));
  const original = User.exists;
  User.exists = () => Promise.reject(new Error("db down"));
  try {
    const res = await request(app)
      .get("/api/v1/users/me")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { message: "Internal server error." });
    assert.ok(!res.text.includes("db down"));
    assert.ok(!res.text.includes("at "));
  } finally {
    User.exists = original;
  }
});
