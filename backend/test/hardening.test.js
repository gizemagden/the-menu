import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

const KEYS = [
  "JWT_ACCESS_SECRET",
  "JWT_ISSUER",
  "JWT_AUDIENCE",
  "ALLOWED_ORIGINS",
];
let saved;

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
  process.env.ALLOWED_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173";
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const LISTED = "http://localhost:5173";
const UNLISTED = "http://evil.example.com";
const TOO_MANY = { message: "Too many requests, please try again later." };

// A body with a non-string email gets 401 without touching Mongo.
const badLogin = (app) =>
  request(app).post("/api/v1/auth/login").send({ email: 1, password: 2 });

test("sets security headers on an API route", async () => {
  const res = await request(createApp()).post("/api/v1/auth/logout");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.ok(res.headers["content-security-policy"]);
  assert.equal(res.headers["x-powered-by"], undefined);
});

test("CORS allows a listed origin with credentials", async () => {
  const res = await request(createApp())
    .post("/api/v1/auth/logout")
    .set("Origin", LISTED);
  assert.equal(res.headers["access-control-allow-origin"], LISTED);
  assert.equal(res.headers["access-control-allow-credentials"], "true");
});

test("CORS does not reflect an unlisted origin", async () => {
  const res = await request(createApp())
    .post("/api/v1/auth/logout")
    .set("Origin", UNLISTED);
  assert.equal(res.headers["access-control-allow-origin"], undefined);
  assert.equal(res.headers["access-control-allow-credentials"], undefined);
});

test("CORS reads ALLOWED_ORIGINS per request, not at app creation", async () => {
  const app = createApp();
  process.env.ALLOWED_ORIGINS = UNLISTED;
  const res = await request(app)
    .post("/api/v1/auth/logout")
    .set("Origin", UNLISTED);
  assert.equal(res.headers["access-control-allow-origin"], UNLISTED);
});

test("CORS denies instead of crashing when config is invalid", async () => {
  const app = createApp();
  delete process.env.JWT_ACCESS_SECRET;
  const res = await request(app)
    .get("/no-such-route")
    .set("Origin", LISTED);
  assert.equal(res.headers["access-control-allow-origin"], undefined);
});

test("CORS preflight for POST with Content-Type from a listed origin succeeds", async () => {
  const res = await request(createApp())
    .options("/api/v1/auth/login")
    .set("Origin", LISTED)
    .set("Access-Control-Request-Method", "POST")
    .set("Access-Control-Request-Headers", "content-type");
  assert.equal(res.status, 204);
  assert.equal(res.headers["access-control-allow-origin"], LISTED);
  assert.equal(res.headers["access-control-allow-credentials"], "true");
  assert.match(res.headers["access-control-allow-methods"], /POST/);
});

test("11th failed login attempt in the window returns 429 JSON (configured max)", async () => {
  const app = createApp({ loginRateLimitMax: 3 });
  for (let i = 0; i < 3; i++) {
    const res = await badLogin(app);
    assert.equal(res.status, 401, `attempt ${i + 1}`);
  }
  const res = await badLogin(app);
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, TOO_MANY);
});

test("default login limit: 10 failed attempts pass, the 11th gets 429 JSON", async () => {
  const app = createApp();
  for (let i = 0; i < 10; i++) {
    const res = await badLogin(app);
    assert.equal(res.status, 401, `attempt ${i + 1}`);
  }
  const res = await badLogin(app);
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, TOO_MANY);
  assert.ok(res.headers["ratelimit"] || res.headers["ratelimit-limit"]);
  assert.equal(res.headers["x-ratelimit-limit"], undefined);
});

test("refresh has its own limit and returns 429 JSON once exceeded", async () => {
  const app = createApp({ refreshRateLimitMax: 2 });
  const hit = () => request(app).post("/api/v1/auth/refresh");
  assert.equal((await hit()).status, 401);
  assert.equal((await hit()).status, 401);
  const res = await hit();
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, TOO_MANY);
});

test("login and refresh do not share a counter", async () => {
  const app = createApp({ loginRateLimitMax: 2, refreshRateLimitMax: 2 });
  const refresh = () => request(app).post("/api/v1/auth/refresh");
  assert.equal((await refresh()).status, 401);
  assert.equal((await refresh()).status, 401);
  assert.equal((await refresh()).status, 429);
  // Refresh budget is used up; failed logins still have their own budget.
  assert.equal((await badLogin(app)).status, 401);
  assert.equal((await badLogin(app)).status, 401);
  assert.equal((await badLogin(app)).status, 429);
});

test("default refresh limit allows far more than 10 calls", async () => {
  const app = createApp();
  for (let i = 0; i < 30; i++) {
    const res = await request(app).post("/api/v1/auth/refresh");
    assert.equal(res.status, 401, `refresh ${i + 1}`);
  }
});

test("rate limit state is per app instance", async () => {
  const a = createApp({ loginRateLimitMax: 1 });
  const b = createApp({ loginRateLimitMax: 1 });
  assert.equal((await badLogin(a)).status, 401);
  assert.equal((await badLogin(a)).status, 429);
  assert.equal((await badLogin(b)).status, 401);
});

test("/auth/logout is not rate limited", async () => {
  const app = createApp({ loginRateLimitMax: 1, refreshRateLimitMax: 1 });
  for (let i = 0; i < 15; i++) {
    const res = await request(app).post("/api/v1/auth/logout");
    assert.equal(res.status, 200, `logout ${i + 1}`);
  }
});

test("with trust proxy set, clients behind the proxy get separate counters", async () => {
  const app = createApp({ loginRateLimitMax: 1 });
  app.set("trust proxy", 1);
  const from = (ip) => badLogin(app).set("X-Forwarded-For", ip);
  assert.equal((await from("203.0.113.1")).status, 401);
  assert.equal((await from("203.0.113.1")).status, 429);
  assert.equal((await from("203.0.113.2")).status, 401);
});

// --- JSON error handler ---

test("malformed JSON body gets a 400 JSON error without a stack trace", async () => {
  const res = await request(createApp())
    .post("/api/v1/auth/login")
    .set("Content-Type", "application/json")
    .send('{"email": "a@b.c", "password":');
  assert.equal(res.status, 400);
  assert.match(res.headers["content-type"], /application\/json/);
  assert.deepEqual(res.body, { message: "Malformed request body." });
  assert.doesNotMatch(res.text, /at .*\.js/);
});

test("oversized JSON body gets a 413 JSON error", async () => {
  const res = await request(createApp())
    .post("/api/v1/auth/login")
    .set("Content-Type", "application/json")
    .send(JSON.stringify({ email: "a@b.c", password: "x".repeat(200 * 1024) }));
  assert.equal(res.status, 413);
  assert.match(res.headers["content-type"], /application\/json/);
  assert.deepEqual(res.body, { message: "Request body is too large." });
});

test("/api-docs and /openapi.yaml still return 200", async () => {
  const app = createApp();
  const docs = await request(app).get("/api-docs");
  assert.equal(docs.status, 200);
  const css = await request(app).get("/api-docs/swagger-ui.css");
  assert.equal(css.status, 200);
  const spec = await request(app).get("/openapi.yaml");
  assert.equal(spec.status, 200);
});

test("/api-docs gets a CSP that allows its inline bootstrap script, API routes keep the default", async () => {
  const app = createApp();
  const docs = await request(app).get("/api-docs");
  assert.match(docs.headers["content-security-policy"], /script-src[^;]*'unsafe-inline'/);
  assert.equal(docs.headers["x-content-type-options"], "nosniff");
  const api = await request(app).post("/api/v1/auth/logout");
  assert.doesNotMatch(api.headers["content-security-policy"], /script-src[^;]*'unsafe-inline'/);
  assert.match(api.headers["content-security-policy"], /script-src 'self'/);
});
