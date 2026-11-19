import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/user.model.js";
import { MenuItem } from "../src/models/menuItem.model.js";
import { signAccessToken } from "../src/utils/jwt.js";
import { startTestDb, stopTestDb, clearTestDb } from "./helpers/db.js";

const KEYS = ["JWT_ACCESS_SECRET", "JWT_ISSUER", "JWT_AUDIENCE"];
let saved;

const app = createApp({ loginRateLimitMax: 1000, refreshRateLimitMax: 1000 });
const BASE = "/api/v1/menuItems";

before(async () => {
  await startTestDb();
  await MenuItem.init();
  await MenuItem.syncIndexes();
});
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

const makeUser = async (name) => {
  const user = await User.create({
    username: name,
    email: `${name}@example.com`,
    password: "password123",
  });
  const token = await signAccessToken(String(user._id));
  return { user, token };
};

const item = (over = {}) => ({
  name: "margherita",
  description: "tomato and cheese",
  type: "pizza",
  price: "10",
  ...over,
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const seed = (owner, over = {}) =>
  MenuItem.create({ ...item(over), owner: owner._id });

const UNAUTH = { message: "Authentication required." };

test("update with an object-valued field returns 400, not 500", async () => {
  const a = await makeUser("alice");
  const doc = await seed(a.user);
  for (const body of [{ name: { a: 1 } }, { price: { $gt: "" } }, { type: ["x", "y"] }]) {
    const res = await request(app)
      .patch(`${BASE}/update/${doc._id}`)
      .set(auth(a.token))
      .send(body);
    assert.equal(res.status, 400, `body ${JSON.stringify(body)}`);
    assert.equal(typeof res.body.message, "string");
  }
  const after = await MenuItem.findById(doc._id);
  assert.equal(after.name, "margherita");
});

test("create with an object-valued field returns 400, not 500", async () => {
  const a = await makeUser("alice");
  for (const over of [{ name: { a: 1 } }, { price: { $gt: "" } }]) {
    const res = await request(app)
      .post(`${BASE}/create`)
      .set(auth(a.token))
      .send(item(over));
    assert.equal(res.status, 400, `body ${JSON.stringify(over)}`);
    assert.equal(typeof res.body.message, "string");
  }
  assert.equal(await MenuItem.countDocuments(), 0);
});

test("all routes 401 without a token", async () => {
  const id = "507f1f77bcf86cd799439011";
  const calls = [
    request(app).post(`${BASE}/create`).send(item()),
    request(app).patch(`${BASE}/update/${id}`).send({ price: "1" }),
    request(app).delete(`${BASE}/delete/${id}`),
    request(app).get(`${BASE}/getMenuItems`),
  ];
  for (const call of calls) {
    const res = await call;
    assert.equal(res.status, 401);
    assert.deepEqual(res.body, UNAUTH);
  }
});

test("list returns only the caller's items", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  await seed(a.user, { name: "alpha" });
  await seed(b.user, { name: "bravo" });
  const res = await request(app)
    .get(`${BASE}/getMenuItems`)
    .set(auth(a.token));
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
  assert.equal(res.body[0].name, "alpha");
  assert.ok(!("owner" in res.body[0]));
});

test("user B cannot update user A's item (404)", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  const doc = await seed(a.user);
  const res = await request(app)
    .patch(`${BASE}/update/${doc._id}`)
    .set(auth(b.token))
    .send({ price: "999" });
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.message, "string");
  const after = await MenuItem.findById(doc._id);
  assert.equal(after.price, "10");
});

test("user B cannot delete user A's item (404)", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  const doc = await seed(a.user);
  const res = await request(app)
    .delete(`${BASE}/delete/${doc._id}`)
    .set(auth(b.token));
  assert.equal(res.status, 404);
  assert.equal(typeof res.body.message, "string");
  assert.ok(await MenuItem.findById(doc._id));
});

test("create ignores an owner supplied in the body", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  const res = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item({ owner: String(b.user._id) }));
  assert.equal(res.status, 201);
  assert.equal(res.body.message, "Menu item is created.");
  assert.ok(!("owner" in res.body.menuItem));
  const stored = await MenuItem.findById(res.body.menuItem._id);
  assert.equal(String(stored.owner), String(a.user._id));
});

test("update cannot reassign owner or change _id", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  const doc = await seed(a.user);
  const res = await request(app)
    .patch(`${BASE}/update/${doc._id}`)
    .set(auth(a.token))
    .send({
      owner: String(b.user._id),
      _id: "507f1f77bcf86cd799439011",
      price: "12",
    });
  assert.equal(res.status, 200);
  assert.equal(res.body.menuItem.price, "12");
  assert.equal(res.body.menuItem._id, String(doc._id));
  assert.ok(!("owner" in res.body.menuItem));
  const stored = await MenuItem.findById(doc._id);
  assert.equal(String(stored.owner), String(a.user._id));
});

test("update with only non-whitelisted fields returns 400", async () => {
  const a = await makeUser("alice");
  const doc = await seed(a.user);
  const res = await request(app)
    .patch(`${BASE}/update/${doc._id}`)
    .set(auth(a.token))
    .send({ owner: String(a.user._id) });
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { message: "No data provided for update" });
});

test("two users can each have an item with the same name and type", async () => {
  const a = await makeUser("alice");
  const b = await makeUser("bob");
  const r1 = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item());
  const r2 = await request(app)
    .post(`${BASE}/create`)
    .set(auth(b.token))
    .send(item());
  assert.equal(r1.status, 201);
  assert.equal(r2.status, 201);
});

test("same owner duplicate (name, type) returns 409", async () => {
  const a = await makeUser("alice");
  const r1 = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item());
  assert.equal(r1.status, 201);
  const r2 = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item());
  assert.equal(r2.status, 409);
  assert.deepEqual(r2.body, {
    message: "An item with this name already exists in this category.",
  });
});

test("same name with a different type for the same owner is allowed", async () => {
  const a = await makeUser("alice");
  await request(app).post(`${BASE}/create`).set(auth(a.token)).send(item());
  const res = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item({ type: "calzone" }));
  assert.equal(res.status, 201);
});

test('update and delete with id "not-an-id" return 404', async () => {
  const a = await makeUser("alice");
  const u = await request(app)
    .patch(`${BASE}/update/not-an-id`)
    .set(auth(a.token))
    .send({ price: "1" });
  assert.equal(u.status, 404);
  assert.equal(typeof u.body.message, "string");
  const d = await request(app)
    .delete(`${BASE}/delete/not-an-id`)
    .set(auth(a.token));
  assert.equal(d.status, 404);
  assert.equal(typeof d.body.message, "string");
});

test("update with an empty body returns 400", async () => {
  const a = await makeUser("alice");
  const doc = await seed(a.user);
  const res = await request(app)
    .patch(`${BASE}/update/${doc._id}`)
    .set(auth(a.token))
    .send({});
  assert.equal(res.status, 400);
  assert.deepEqual(res.body, { message: "No data provided for update" });
});

test("update that collides with another of the owner's items returns 409", async () => {
  const a = await makeUser("alice");
  await seed(a.user, { name: "one" });
  const two = await seed(a.user, { name: "two" });
  const res = await request(app)
    .patch(`${BASE}/update/${two._id}`)
    .set(auth(a.token))
    .send({ name: "one" });
  assert.equal(res.status, 409);
  assert.deepEqual(res.body, {
    message: "An item with this name already exists in this category.",
  });
});

test("create, update and delete bodies never contain owner", async () => {
  const a = await makeUser("alice");
  const c = await request(app)
    .post(`${BASE}/create`)
    .set(auth(a.token))
    .send(item());
  assert.equal(c.status, 201);
  assert.ok(!c.text.includes("owner"));
  const u = await request(app)
    .patch(`${BASE}/update/${c.body.menuItem._id}`)
    .set(auth(a.token))
    .send({ price: "11" });
  assert.equal(u.status, 200);
  assert.ok(!u.text.includes("owner"));
  const d = await request(app)
    .delete(`${BASE}/delete/${c.body.menuItem._id}`)
    .set(auth(a.token));
  assert.equal(d.status, 200);
  assert.deepEqual(d.body, { message: "Menu item successfully deleted." });
});
