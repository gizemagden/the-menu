import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { SignJWT, UnsecuredJWT } from "jose";
import { signAccessToken, verifyAccessToken } from "../src/utils/jwt.js";

const KEYS = ["JWT_ACCESS_SECRET", "JWT_ISSUER", "JWT_AUDIENCE"];
let saved;

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  process.env.JWT_ACCESS_SECRET = "a".repeat(32);
  process.env.JWT_ISSUER = "the-menu";
  process.env.JWT_AUDIENCE = "the-menu-web";
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

const secret = (s = "a".repeat(32)) => new TextEncoder().encode(s);

function signRaw({ key = secret(), issuer = "the-menu", audience = "the-menu-web", iat, exp, subject = "user-1" }) {
  const now = Math.floor(Date.now() / 1000);
  const jwt = new SignJWT({}).setProtectedHeader({ alg: "HS256" });
  if (subject !== null) jwt.setSubject(subject);
  return jwt
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt(iat ?? now)
    .setExpirationTime(exp ?? now + 900)
    .sign(key);
}

test("round-trips the user id as sub", async () => {
  const token = await signAccessToken("user-123");
  const payload = await verifyAccessToken(token);
  assert.equal(payload.sub, "user-123");
});

test("rejects an expired token", async () => {
  const now = Math.floor(Date.now() / 1000);
  const token = await signRaw({ iat: now - 2000, exp: now - 1000 });
  await assert.rejects(() => verifyAccessToken(token));
});

test("rejects a token signed with a different secret", async () => {
  const token = await signRaw({ key: secret("b".repeat(32)) });
  await assert.rejects(() => verifyAccessToken(token));
});

test("rejects wrong issuer", async () => {
  const token = await signRaw({ issuer: "someone-else" });
  await assert.rejects(() => verifyAccessToken(token));
});

test("rejects wrong audience", async () => {
  const token = await signRaw({ audience: "other-app" });
  await assert.rejects(() => verifyAccessToken(token));
});

test("rejects an unsigned alg=none token", async () => {
  const now = Math.floor(Date.now() / 1000);
  const token = new UnsecuredJWT({})
    .setSubject("user-1")
    .setIssuer("the-menu")
    .setAudience("the-menu-web")
    .setIssuedAt(now)
    .setExpirationTime(now + 900)
    .encode();
  await assert.rejects(() => verifyAccessToken(token));
});

test("rejects a token without sub", async () => {
  const token = await signRaw({ subject: null });
  await assert.rejects(() => verifyAccessToken(token), {
    code: "ERR_JWT_CLAIM_VALIDATION_FAILED",
    claim: "sub",
  });
});
