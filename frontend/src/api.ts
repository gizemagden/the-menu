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

export async function callApi(
  path: string,
  options: RequestInit = {},
): Promise<ApiResult> {
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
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
    return request<{ message: string; user: User }>("/users/login", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },
  logout(email: string) {
    return request<{ message: string }>("/users/logout", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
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
