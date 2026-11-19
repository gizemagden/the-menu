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

test("11th login attempt in the window returns 429 JSON", async () => {
  const app = createApp({ authRateLimitMax: 10 });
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

test("refresh is rate limited too", async () => {
  const app = createApp({ authRateLimitMax: 2 });
  const hit = () => request(app).post("/api/v1/auth/refresh");
  assert.equal((await hit()).status, 401);
  assert.equal((await hit()).status, 401);
  const res = await hit();
  assert.equal(res.status, 429);
  assert.deepEqual(res.body, TOO_MANY);
});

test("rate limit state is per app instance", async () => {
  const a = createApp({ authRateLimitMax: 1 });
  const b = createApp({ authRateLimitMax: 1 });
  assert.equal((await badLogin(a)).status, 401);
  assert.equal((await badLogin(a)).status, 429);
  assert.equal((await badLogin(b)).status, 401);
});

test("/auth/logout is not rate limited", async () => {
  const app = createApp({ authRateLimitMax: 1 });
  for (let i = 0; i < 5; i++) {
    const res = await request(app).post("/api/v1/auth/logout");
    assert.equal(res.status, 200, `logout ${i + 1}`);
  }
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
