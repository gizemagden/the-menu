import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTrustProxy } from "../src/config/proxy.js";

const MESSAGE = /TRUST_PROXY must be a non-negative integer hop count/;

test("unset or empty TRUST_PROXY means leave trust proxy alone", () => {
  assert.equal(parseTrustProxy(undefined), undefined);
  assert.equal(parseTrustProxy(""), undefined);
  assert.equal(parseTrustProxy("   "), undefined);
});

test("a non-negative integer string is returned as a hop count", () => {
  assert.equal(parseTrustProxy("0"), 0);
  assert.equal(parseTrustProxy("1"), 1);
  assert.equal(parseTrustProxy("2"), 2);
  assert.equal(parseTrustProxy(" 3 "), 3);
});

test("any other value fails with a clear message", () => {
  for (const bad of ["true", "false", "-1", "1.5", "loopback", "10.0.0.1", "1a", "0x1"]) {
    assert.throws(() => parseTrustProxy(bad), MESSAGE, `value ${bad}`);
  }
});
