import { SESSION_REFRESH_RETRY_MS } from "./sessionRetry";
import type { MenuItem, User } from "./types";

export type ApiResult = {
  ok: boolean;
  status: number;
  body: unknown;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function messageFrom(body: unknown, fallback: string) {
  if (body && typeof body === "object" && "message" in body) {
    const message = (body as { message: unknown }).message;
    if (typeof message === "string") return message;
  }
  return fallback;
}

type RefreshOutcome = "ok" | "expired" | "transient";

let accessToken: string | null = null;
const sessionExpiredHandlers = new Set<() => void>();
let refreshInFlight: Promise<RefreshOutcome> | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function onSessionExpired(handler: () => void) {
  // Wrap so the same function subscribed twice gets independent unsubscribes.
  const entry = () => handler();
  sessionExpiredHandlers.add(entry);
  return () => {
    sessionExpiredHandlers.delete(entry);
  };
}

function isAuthPath(path: string) {
  return path.startsWith("/auth/");
}

async function send(
  path: string,
  options: RequestInit,
  token: string | null,
): Promise<ApiResult> {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    ...(isAuthPath(path) ? { credentials: "include" as const } : {}),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
    signal: options.signal ?? AbortSignal.timeout(8000),
  });

  const text = await response.text();
  let body: unknown = text;

  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  return {
    ok: response.ok,
    status: response.status,
    body,
  };
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function expireSession() {
  accessToken = null;
  for (const handler of [...sessionExpiredHandlers]) {
    try {
      handler();
    } catch {
      // A failing listener must not affect other listeners or the caller.
    }
  }
}

// Mid-session refresh. Resolves "ok" when a new access token was stored,
// "expired" only when the server answered 401 twice (one retry covers another
// tab rotating the shared cookie at the same moment), and "transient" for any
// other answer (429, 5xx): the session is kept. Network/timeout errors reject
// and leave state alone. All concurrent callers share one attempt, retry
// included. Session restore (authApi.refresh in auth.tsx) does not go through
// here and has its own retry.
function refreshSession(): Promise<RefreshOutcome> {
  refreshInFlight ??= (async () => {
    try {
      let result = await send("/auth/refresh", { method: "POST" }, null);
      if (result.status === 401) {
        await wait(SESSION_REFRESH_RETRY_MS);
        result = await send("/auth/refresh", { method: "POST" }, null);
      }
      const token =
        result.body && typeof result.body === "object"
          ? (result.body as { accessToken?: unknown }).accessToken
          : undefined;
      if (result.ok && typeof token === "string") {
        accessToken = token;
        return "ok";
      }
      if (result.status === 401) {
        expireSession();
        return "expired";
      }
      return "transient";
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function callApi(
  path: string,
  options: RequestInit = {},
): Promise<ApiResult> {
  const sentToken = accessToken;
  const result = await send(path, options, sentToken);

  if (result.status !== 401 || isAuthPath(path)) return result;

  // Another request may already have refreshed while this one was in flight.
  const alreadyRefreshed = accessToken !== null && accessToken !== sentToken;
  if (!alreadyRefreshed && (await refreshSession()) !== "ok") return result;

  return send(path, options, accessToken);
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let result: ApiResult;
  try {
    result = await callApi(path, options);
  } catch (error) {
    const message =
      error instanceof Error && error.name === "TimeoutError"
        ? "The server took too long to respond. Is the backend running on port 4000?"
        : error instanceof Error
          ? error.message
          : "Network error. Is the backend running on port 4000?";
    throw new ApiError(0, message);
  }

  if (!result.ok) {
    throw new ApiError(result.status, messageFrom(result.body, "Request failed"));
  }

  return result.body as T;
}

export type Credentials = {
  email: string;
  password: string;
};

export type SignupInput = Credentials & {
  username: string;
};

export type MenuItemInput = {
  name: string;
  description: string;
  type: string;
  price: string;
};

export const authApi = {
  signup(input: SignupInput) {
    return request<{ message: string; user: User }>("/users/create", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  login(input: Credentials) {
    return request<{ message: string; user: User; accessToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  },
  refresh() {
    return request<{ accessToken: string; user: User }>("/auth/refresh", {
      method: "POST",
    });
  },
  logout() {
    return request<{ message: string }>("/auth/logout", { method: "POST" });
  },
  me() {
    return request<{ user: User }>("/users/me");
  },
};

export const menuApi = {
  list() {
    return request<MenuItem[]>("/menuItems/getMenuItems");
  },
  create(input: MenuItemInput) {
    return request<{ message: string; menuItem: MenuItem }>(
      "/menuItems/create",
      {
        method: "POST",
        body: JSON.stringify(input),
      },
    );
  },
  update(id: string, input: Partial<MenuItemInput>) {
    return request<{ message: string; menuItem: MenuItem }>(
      `/menuItems/update/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      },
    );
  },
  remove(id: string) {
    return request<{ message: string }>(`/menuItems/delete/${id}`, {
      method: "DELETE",
    });
  },
};
