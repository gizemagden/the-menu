import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { getAuthConfig } from "../src/config/auth.js";

const KEYS = [
  "JWT_ACCESS_SECRET",
  "JWT_ISSUER",
  "JWT_AUDIENCE",
  "ALLOWED_ORIGINS",
  "NODE_ENV",
];
let saved;

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
  delete process.env.ALLOWED_ORIGINS;
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

test("throws when JWT_ACCESS_SECRET is missing", () => {
  delete process.env.JWT_ACCESS_SECRET;
  assert.throws(() => getAuthConfig(), /JWT_ACCESS_SECRET/);
});

test("throws when secret is shorter than 32 bytes", () => {
  process.env.JWT_ACCESS_SECRET = "short";
  assert.throws(() => getAuthConfig(), /JWT_ACCESS_SECRET/);
});

test("returns 900 access ttl and parsed allowedOrigins", () => {
  process.env.ALLOWED_ORIGINS = "https://a.example, https://b.example";
  const cfg = getAuthConfig();
  assert.equal(cfg.accessTtlSeconds, 900);
  assert.equal(cfg.refreshTtlMs, 604800000);
  assert.deepEqual(cfg.allowedOrigins, ["https://a.example", "https://b.example"]);
  assert.equal(cfg.issuer, "the-menu");
  assert.equal(cfg.audience, "the-menu-web");
  assert.ok(cfg.accessSecret instanceof Uint8Array);
});

test("defaults allowedOrigins to the two dev origins", () => {
  assert.deepEqual(getAuthConfig().allowedOrigins, [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);
});
