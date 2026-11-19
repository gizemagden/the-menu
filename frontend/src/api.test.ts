import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ApiError,
  authApi,
  menuApi,
  onSessionExpired,
  setAccessToken,
} from "./api";

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const unsubscribers: Array<() => void> = [];

function subscribe(handler: () => void) {
  const off = onSessionExpired(handler);
  unsubscribers.push(off);
  return off;
}

beforeEach(() => {
  setAccessToken(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  setAccessToken(null);
  unsubscribers.splice(0).forEach((off) => off());
});

describe("menuApi", () => {
  it("lists menu items from /api/v1/menuItems/getMenuItems", async () => {
    const items = [
      { _id: "1", name: "soup", description: "hot soup", type: "starter", price: "5" },
    ];
    const fetchMock = mockFetch(200, items);

    await expect(menuApi.list()).resolves.toEqual(items);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/menuItems/getMenuItems",
      expect.any(Object),
    );
  });

  it("throws ApiError with the server message on failure", async () => {
    mockFetch(400, { message: "All fields are required." });

    const error = await menuApi
      .create({ name: "", description: "", type: "", price: "" })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: "All fields are required." });
  });
});

const user = { id: "u1", username: "ann", email: "ann@example.com" };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function headersOf(call: unknown[]) {
  return (call[1] as RequestInit).headers as Record<string, string>;
}

function urlsOf(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.map((c) => c[0]);
}

const LIST = "/api/v1/menuItems/getMenuItems";
const REFRESH = "/api/v1/auth/refresh";

describe("token layer", () => {
  it("attaches the bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, []));
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("tok-1");

    await menuApi.list();

    expect(fetchMock.mock.calls[0][0]).toBe(LIST);
    expect(headersOf(fetchMock.mock.calls[0])).toMatchObject({
      Authorization: "Bearer tok-1",
      "Content-Type": "application/json",
    });
  });

  it("sends no Authorization header without a token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, []));
    vi.stubGlobal("fetch", fetchMock);

    await menuApi.list();

    expect(headersOf(fetchMock.mock.calls[0])).not.toHaveProperty("Authorization");
  });

  it("401 triggers one refresh then retries with the new token", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(401, { message: "Authentication required." }))
      .mockResolvedValueOnce(json(200, { accessToken: "tok-2", user }))
      .mockResolvedValueOnce(json(200, []));
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("old");

    await expect(menuApi.list()).resolves.toEqual([]);

    expect(urlsOf(fetchMock)).toEqual([LIST, REFRESH, LIST]);
    expect(headersOf(fetchMock.mock.calls[0]).Authorization).toBe("Bearer old");
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe("POST");
    expect(headersOf(fetchMock.mock.calls[2]).Authorization).toBe("Bearer tok-2");
  });

  it("three concurrent 401s cause exactly one refresh call", async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === REFRESH) return json(200, { accessToken: "tok-2", user });
      const auth = ((init?.headers ?? {}) as Record<string, string>).Authorization;
      return auth === "Bearer tok-2" ? json(200, []) : json(401, { message: "x" });
    });
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("old");

    await Promise.all([menuApi.list(), menuApi.list(), menuApi.list()]);

    expect(urlsOf(fetchMock).filter((u) => u === REFRESH)).toHaveLength(1);
    expect(urlsOf(fetchMock)).toHaveLength(7);
  });

  it("a second 401 after the retry is surfaced and does not loop", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === REFRESH
        ? json(200, { accessToken: "tok-2", user })
        : json(401, { message: "Authentication required." }),
    );
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("old");

    const error = await menuApi.list().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 401, message: "Authentication required." });
    expect(urlsOf(fetchMock)).toEqual([LIST, REFRESH, LIST]);
  });

  it("failed refresh clears the token and fires onSessionExpired once", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url === REFRESH
        ? json(401, { message: "Invalid or expired session." })
        : json(401, { message: "Authentication required." }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const handler = vi.fn();
    const off = onSessionExpired(handler);
    setAccessToken("old");

    const error = await menuApi.list().catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 401, message: "Authentication required." });
    expect(handler).toHaveBeenCalledTimes(1);
    off();

    fetchMock.mockClear();
    await menuApi.list().catch(() => undefined);
    expect(headersOf(fetchMock.mock.calls[0])).not.toHaveProperty("Authorization");
  });

  it("a network error during refresh keeps the token and does not fire onSessionExpired", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === REFRESH) throw new TypeError("Failed to fetch");
      return json(401, { message: "Authentication required." });
    });
    vi.stubGlobal("fetch", fetchMock);
    const handler = vi.fn();
    const off = onSessionExpired(handler);
    setAccessToken("keep-me");

    const error = await menuApi.list().catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 0, message: "Failed to fetch" });
    expect(handler).not.toHaveBeenCalled();

    fetchMock.mockClear();
    await menuApi.list().catch(() => undefined);
    expect(headersOf(fetchMock.mock.calls[0]).Authorization).toBe("Bearer keep-me");
    off();
  });

  it("/auth/* calls send credentials include", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, { message: "ok", user, accessToken: "t" }))
      .mockResolvedValueOnce(json(200, { accessToken: "t2", user }))
      .mockResolvedValueOnce(json(200, { message: "bye" }));
    vi.stubGlobal("fetch", fetchMock);

    await authApi.login({ email: "ann@example.com", password: "pw" });
    await authApi.refresh();
    await authApi.logout();

    expect(urlsOf(fetchMock)).toEqual([
      "/api/v1/auth/login",
      "/api/v1/auth/refresh",
      "/api/v1/auth/logout",
    ]);
    for (const call of fetchMock.mock.calls) {
      expect(call[1]).toMatchObject({ method: "POST", credentials: "include" });
    }
    expect((fetchMock.mock.calls[0][1] as RequestInit).body).toBe(
      JSON.stringify({ email: "ann@example.com", password: "pw" }),
    );
  });

  it("a 401 from /auth/login does not trigger a refresh", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json(401, { message: "Invalid credentials." }));
    vi.stubGlobal("fetch", fetchMock);
    const handler = vi.fn();
    const off = onSessionExpired(handler);

    const error = await authApi
      .login({ email: "a@b.c", password: "bad" })
      .catch((e: unknown) => e);

    expect(error).toMatchObject({ status: 401, message: "Invalid credentials." });
    expect(urlsOf(fetchMock)).toEqual(["/api/v1/auth/login"]);
    expect(handler).not.toHaveBeenCalled();
    off();
  });

  it("logout takes no argument and sends no body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { message: "bye" }));
    vi.stubGlobal("fetch", fetchMock);

    expect(authApi.logout.length).toBe(0);
    await authApi.logout();

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(init.body).toBeUndefined();
  });

  it("me calls /users/me with the bearer token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(json(200, { user }));
    vi.stubGlobal("fetch", fetchMock);
    setAccessToken("tok");

    await expect(authApi.me()).resolves.toEqual({ user });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/users/me");
    expect(headersOf(fetchMock.mock.calls[0]).Authorization).toBe("Bearer tok");
  });

  it("the unsubscribe function stops notifications", async () => {
    const fetchMock = vi.fn(async () => json(401, { message: "x" }));
    vi.stubGlobal("fetch", fetchMock);
    const handler = vi.fn();
    const off = onSessionExpired(handler);
    off();
    setAccessToken("old");

    await menuApi.list().catch(() => undefined);

    expect(handler).not.toHaveBeenCalled();
  });

  it("a throwing session-expired handler does not stop others or change the 401 outcome", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url === REFRESH) {
        return json(401, { message: "Invalid or expired session." });
      }
      return json(401, { message: "Authentication required." });
    });
    vi.stubGlobal("fetch", fetchMock);
    const thrower = vi.fn(() => {
      throw new Error("handler blew up");
    });
    const second = vi.fn();
    subscribe(thrower);
    subscribe(second);
    setAccessToken("old");

    const errors = await Promise.all([
      menuApi.list().catch((e: unknown) => e),
      menuApi.list().catch((e: unknown) => e),
    ]);

    for (const error of errors) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 401, message: "Authentication required." });
    }
    expect(urlsOf(fetchMock).filter((u) => u === REFRESH)).toHaveLength(1);
    expect(thrower).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);

    fetchMock.mockClear();
    await menuApi.list().catch(() => undefined);
    expect(headersOf(fetchMock.mock.calls[0])).not.toHaveProperty("Authorization");
  });
});
