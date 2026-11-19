import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import bcrypt from "bcrypt";
import { createApp } from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { RefreshToken } from "../src/models/refreshToken.model.js";
import { verifyAccessToken } from "../src/utils/jwt.js";
import { GRACE_MS } from "../src/services/refreshToken.service.js";
import { startTestDb, stopTestDb, clearTestDb } from "./helpers/db.js";

const KEYS = ["JWT_ACCESS_SECRET", "JWT_ISSUER", "JWT_AUDIENCE", "NODE_ENV"];
let saved;

// High limit so the many login/refresh calls here never hit the rate limiter.
const app = createApp({ loginRateLimitMax: 1000, refreshRateLimitMax: 1000 });

before(startTestDb);
after(stopTestDb);

beforeEach(async () => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
  delete process.env.NODE_ENV;
  await clearTestDb();
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const EMAIL = "tester@example.com";
const PASSWORD = "password123";
const INVALID_CREDENTIALS = { message: "Invalid credentials." };
const INVALID_SESSION = { message: "Invalid or expired session." };
const PASSWORD_LENGTH = { message: "Password must be 8 to 72 characters." };
const SIGNUP_REQUIRED = {
  message: "Username, email and password are required strings.",
};

const makeUser = () =>
  User.create({ username: "tester", email: EMAIL, password: PASSWORD });

// Returns the raw Set-Cookie line for refresh_token, or undefined.
const refreshCookieLine = (res) =>
  (res.headers["set-cookie"] ?? []).find((c) => c.startsWith("refresh_token="));

const refreshCookieValue = (res) => {
  const line = refreshCookieLine(res);
  if (!line) return undefined;
  return line.split(";")[0].slice("refresh_token=".length);
};

const assertCookieCleared = (res) => {
  const line = refreshCookieLine(res);
  assert.ok(line, "expected a Set-Cookie for refresh_token");
  assert.match(line, /^refresh_token=;/);
  assert.match(line, /Path=\/api\/v1\/auth/);
  assert.match(line, /Expires=Thu, 01 Jan 1970/);
};

const login = (body) => request(app).post("/api/v1/auth/login").send(body);

const refreshWith = (token) => {
  const req = request(app).post("/api/v1/auth/refresh");
  return token ? req.set("Cookie", `refresh_token=${token}`) : req;
};

// --- login ---

test("login success returns accessToken and httpOnly SameSite=Strict cookie scoped to /api/v1/auth", async () => {
  const user = await makeUser();
  const res = await login({ email: EMAIL, password: PASSWORD });

  assert.equal(res.status, 200);
  assert.equal(typeof res.body.message, "string");
  assert.deepEqual(res.body.user, {
    id: String(user._id),
    email: EMAIL,
    username: "tester",
  });
  assert.equal(typeof res.body.accessToken, "string");

  const payload = await verifyAccessToken(res.body.accessToken);
  assert.equal(payload.sub, String(user._id));

  const line = refreshCookieLine(res);
  assert.ok(line, "expected refresh_token cookie");
  assert.ok(refreshCookieValue(res).length > 0);
  assert.match(line, /; HttpOnly/);
  assert.match(line, /; SameSite=Strict/);
  assert.match(line, /; Path=\/api\/v1\/auth(;|$)/);
  assert.match(line, /; Max-Age=604800(;|$)/);
  assert.doesNotMatch(line, /; Secure/);
});

test("login cookie is Secure in production", async () => {
  await makeUser();
  process.env.NODE_ENV = "production";
  const res = await login({ email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 200);
  assert.match(refreshCookieLine(res), /; Secure/);
});

test("login email is case-insensitive", async () => {
  await makeUser();
  const res = await login({ email: "Tester@Example.COM", password: PASSWORD });
  assert.equal(res.status, 200);
});

test("access token from login works on GET /users/me", async () => {
  const user = await makeUser();
  const { body } = await login({ email: EMAIL, password: PASSWORD });
  const res = await request(app)
    .get("/api/v1/users/me")
    .set("Authorization", `Bearer ${body.accessToken}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.user.id, String(user._id));
});

test("login wrong password and unknown email return identical 401 body", async () => {
  await makeUser();
  const wrong = await login({ email: EMAIL, password: "wrong-password" });
  const unknown = await login({ email: "nobody@example.com", password: PASSWORD });

  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.body, INVALID_CREDENTIALS);
  assert.deepEqual(unknown.body, INVALID_CREDENTIALS);
  assert.equal(refreshCookieLine(wrong), undefined);
  assert.equal(refreshCookieLine(unknown), undefined);
});

test("login with unknown email still runs bcrypt.compare (timing)", async () => {
  const original = bcrypt.compare;
  let calls = 0;
  bcrypt.compare = (...args) => {
    calls++;
    return original.apply(bcrypt, args);
  };
  try {
    const res = await login({ email: "nobody@example.com", password: PASSWORD });
    assert.equal(res.status, 401);
    assert.equal(calls, 1);
  } finally {
    bcrypt.compare = original;
  }
});

test("login with non-string or missing email/password returns 400 or 401, never 500", async () => {
  await makeUser();
  const bodies = [
    {},
    { email: EMAIL },
    { password: PASSWORD },
    { email: "", password: "" },
    { email: 123, password: PASSWORD },
    { email: EMAIL, password: 12345678 },
    { email: [EMAIL], password: PASSWORD },
    { email: EMAIL, password: [PASSWORD] },
    { email: EMAIL, password: { $ne: null } },
    { email: null, password: null },
  ];
  for (const body of bodies) {
    const res = await login(body);
    assert.equal(res.status, 401, `body ${JSON.stringify(body)}`);
    assert.deepEqual(res.body, INVALID_CREDENTIALS);
  }
});

test("login without a body returns 401, not 500", async () => {
  const res = await request(app).post("/api/v1/auth/login");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_CREDENTIALS);
});

test('login with {"$ne":null} email is rejected', async () => {
  await makeUser();
  const original = User.findOne;
  let queried = false;
  User.findOne = (...args) => {
    queried = true;
    return original.apply(User, args);
  };
  try {
    const res = await login({ email: { $ne: null }, password: PASSWORD });
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, INVALID_CREDENTIALS);
    assert.equal(refreshCookieLine(res), undefined);
    assert.equal(queried, false, "non-string email must not reach Mongo");
  } finally {
    User.findOne = original;
  }
});

test("login returns JSON 500 without leaking the error when the DB throws", async () => {
  const original = User.findOne;
  User.findOne = () => {
    throw new Error("db down");
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    const res = await login({ email: EMAIL, password: PASSWORD });
    assert.equal(res.status, 500);
    assert.deepEqual(res.body, { message: "Internal server error." });
  } finally {
    User.findOne = original;
    console.error = originalError;
  }
});

// --- refresh ---

test("refresh rotates: new cookie differs and old one no longer works after the grace window", async () => {
  const user = await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const first = refreshCookieValue(loginRes);

  const res = await refreshWith(first);
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.accessToken, "string");
  assert.deepEqual(res.body.user, {
    id: String(user._id),
    email: EMAIL,
    username: "tester",
  });
  const payload = await verifyAccessToken(res.body.accessToken);
  assert.equal(payload.sub, String(user._id));

  const line = refreshCookieLine(res);
  assert.match(line, /; HttpOnly/);
  assert.match(line, /; SameSite=Strict/);
  assert.match(line, /; Path=\/api\/v1\/auth(;|$)/);
  const second = refreshCookieValue(res);
  assert.ok(second);
  assert.notEqual(second, first);

  // Push the first token's usedAt beyond the grace window.
  await RefreshToken.updateMany(
    { usedAt: { $ne: null } },
    { $set: { usedAt: new Date(Date.now() - GRACE_MS - 1000) } },
  );

  const replay = await refreshWith(first);
  assert.equal(replay.status, 401);
  assert.deepEqual(replay.body, INVALID_SESSION);
  assertCookieCleared(replay);

  // Reuse revoked the whole family, so the newest token is dead too.
  const newest = await refreshWith(second);
  assert.equal(newest.status, 401);
  assert.deepEqual(newest.body, INVALID_SESSION);
});

test("refresh without cookie is 401", async () => {
  const res = await refreshWith(undefined);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
  assertCookieCleared(res);
});

test("refresh ignores a token sent in the body", async () => {
  await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const token = refreshCookieValue(loginRes);
  const res = await request(app)
    .post("/api/v1/auth/refresh")
    .send({ refresh_token: token, refreshToken: token });
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
});

test("refresh with a cookie-parser JSON-form cookie is 401 and clears the cookie", async () => {
  const res = await request(app)
    .post("/api/v1/auth/refresh")
    .set("Cookie", 'refresh_token=j:{"$ne":null}');
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
  assertCookieCleared(res);
});

test("refresh with an unknown token is 401 and clears the cookie", async () => {
  const res = await refreshWith("not-a-real-token");
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
  assertCookieCleared(res);
});

test("refresh for a deleted user is 401 and revokes the family", async () => {
  await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const token = refreshCookieValue(loginRes);
  await User.deleteMany({});

  const res = await refreshWith(token);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
  assertCookieCleared(res);

  const live = await RefreshToken.countDocuments({ revokedAt: null });
  assert.equal(live, 0);
});

test("refresh after logout is 401", async () => {
  await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const token = refreshCookieValue(loginRes);

  const out = await request(app)
    .post("/api/v1/auth/logout")
    .set("Cookie", `refresh_token=${token}`);
  assert.equal(out.status, 200);
  assert.equal(typeof out.body.message, "string");
  assertCookieCleared(out);

  const res = await refreshWith(token);
  assert.equal(res.status, 401);
  assert.deepEqual(res.body, INVALID_SESSION);
});

test("two parallel refreshes with the same cookie: one 200, the loser does not clear the cookie or revoke the family", async () => {
  await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const token = refreshCookieValue(loginRes);

  const results = await Promise.all([refreshWith(token), refreshWith(token)]);
  const winners = results.filter((r) => r.status === 200);
  const losers = results.filter((r) => r.status !== 200);
  assert.equal(winners.length, 1);
  assert.equal(losers.length, 1);

  const [winner] = winners;
  const [loser] = losers;
  const rotated = refreshCookieValue(winner);
  assert.ok(rotated, "winner must set the rotated cookie");
  assert.notEqual(rotated, token);

  assert.equal(loser.status, 401);
  assert.deepEqual(loser.body, INVALID_SESSION);
  assert.equal(refreshCookieLine(loser), undefined, "loser must not touch the cookie");

  assert.equal(await RefreshToken.countDocuments({ revokedAt: { $ne: null } }), 0);
  const next = await refreshWith(rotated);
  assert.equal(next.status, 200);
});

test("a used token presented inside the grace window gets 401 without clearing the cookie", async () => {
  await makeUser();
  const loginRes = await login({ email: EMAIL, password: PASSWORD });
  const first = refreshCookieValue(loginRes);
  const ok = await refreshWith(first);
  assert.equal(ok.status, 200);

  const late = await refreshWith(first);
  assert.equal(late.status, 401);
  assert.deepEqual(late.body, INVALID_SESSION);
  assert.equal(refreshCookieLine(late), undefined);
  assert.equal(await RefreshToken.countDocuments({ revokedAt: { $ne: null } }), 0);
});

// --- default rate limits ---

test("default limits: many refreshes followed by a login never hit 429", async () => {
  const defaults = createApp();
  await makeUser();
  const first = await request(defaults)
    .post("/api/v1/auth/login")
    .send({ email: EMAIL, password: PASSWORD });
  assert.equal(first.status, 200);
  let token = refreshCookieValue(first);
  for (let i = 0; i < 15; i++) {
    const res = await request(defaults)
      .post("/api/v1/auth/refresh")
      .set("Cookie", `refresh_token=${token}`);
    assert.equal(res.status, 200, `refresh ${i + 1}`);
    token = refreshCookieValue(res);
  }
  const res = await request(defaults)
    .post("/api/v1/auth/login")
    .send({ email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 200);
});

test("successful logins do not consume the login budget", async () => {
  const limited = createApp({ loginRateLimitMax: 2 });
  await makeUser();
  for (let i = 0; i < 5; i++) {
    const res = await request(limited)
      .post("/api/v1/auth/login")
      .send({ email: EMAIL, password: PASSWORD });
    assert.equal(res.status, 200, `login ${i + 1}`);
  }
});

test("default limits: more than 10 successful logins in a row succeed", async () => {
  const defaults = createApp();
  await makeUser();
  for (let i = 0; i < 12; i++) {
    const res = await request(defaults)
      .post("/api/v1/auth/login")
      .send({ email: EMAIL, password: PASSWORD });
    assert.equal(res.status, 200, `login ${i + 1}`);
  }
});

// --- logout ---

test("logout without cookie is 200", async () => {
  const res = await request(app).post("/api/v1/auth/logout");
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.message, "string");
  assertCookieCleared(res);
});

test("logout with an unknown cookie is 200", async () => {
  const res = await request(app)
    .post("/api/v1/auth/logout")
    .set("Cookie", "refresh_token=garbage");
  assert.equal(res.status, 200);
  assertCookieCleared(res);
});

// --- signup ---

const signup = (body) => request(app).post("/api/v1/users/create").send(body);

test("signup rejects 7-char and 73-char passwords", async () => {
  const short = await signup({ username: "shorty", email: "s@example.com", password: "a".repeat(7) });
  assert.equal(short.status, 400);
  assert.deepEqual(short.body, PASSWORD_LENGTH);

  const long = await signup({ username: "longy", email: "l@example.com", password: "a".repeat(73) });
  assert.equal(long.status, 400);
  assert.deepEqual(long.body, PASSWORD_LENGTH);

  assert.equal(await User.countDocuments(), 0);
});

test("signup rejects a password over 72 UTF-8 bytes even if under 72 characters", async () => {
  // 40 characters, 120 bytes.
  const res = await signup({ username: "bytes", email: "b@example.com", password: "€".repeat(40) });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, PASSWORD_LENGTH);
  assert.equal(await User.countDocuments(), 0);
});

test("signup accepts 8-char and 72-char passwords", async () => {
  const min = await signup({ username: "mini", email: "m@example.com", password: "a".repeat(8) });
  assert.equal(min.status, 201);
  const max = await signup({ username: "maxi", email: "x@example.com", password: "a".repeat(72) });
  assert.equal(max.status, 201);
  assert.deepEqual(Object.keys(max.body.user).sort(), ["email", "id", "username"]);

  const res = await login({ email: "x@example.com", password: "a".repeat(72) });
  assert.equal(res.status, 200);
});

test("signup rejects non-string fields with 400", async () => {
  const bodies = [
    { username: ["u"], email: "a@example.com", password: PASSWORD },
    { username: "user1", email: { $ne: null }, password: PASSWORD },
    { username: "user1", email: "a@example.com", password: 12345678 },
  ];
  for (const body of bodies) {
    const res = await signup(body);
    assert.equal(res.status, 400, `body ${JSON.stringify(body)}`);
    assert.deepEqual(res.body, SIGNUP_REQUIRED);
  }
  const empty = await request(app).post("/api/v1/users/create");
  assert.equal(empty.status, 400);
  assert.deepEqual(empty.body, SIGNUP_REQUIRED);
});

test("signup duplicate email is 409", async () => {
  await makeUser();
  const res = await signup({ username: "other", email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 409);
  assert.equal(typeof res.body.message, "string");
});

test("signup duplicate username is 409", async () => {
  await makeUser();
  await User.init();
  const res = await signup({ username: "tester", email: "new@example.com", password: PASSWORD });
  assert.equal(res.status, 409);
  assert.equal(typeof res.body.message, "string");
});

test("signup does not log the created user", async () => {
  const originalLog = console.log;
  const logged = [];
  console.log = (...args) => logged.push(args);
  try {
    const res = await signup({ username: "quiet", email: "q@example.com", password: PASSWORD });
    assert.equal(res.status, 201);
  } finally {
    console.log = originalLog;
  }
  assert.equal(logged.length, 0);
});

// --- old routes ---

test("old /users/login route is gone (404)", async () => {
  await makeUser();
  const res = await request(app)
    .post("/api/v1/users/login")
    .send({ email: EMAIL, password: PASSWORD });
  assert.equal(res.status, 404);
  const out = await request(app).post("/api/v1/users/logout").send({ email: EMAIL });
  assert.equal(out.status, 404);
});
