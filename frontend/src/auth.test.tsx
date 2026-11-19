import { StrictMode } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./auth";
import * as api from "./api";
import type { User } from "./types";

vi.mock("./api", () => ({
  authApi: {
    refresh: vi.fn(),
    login: vi.fn(),
    signup: vi.fn(),
    logout: vi.fn(),
  },
  setAccessToken: vi.fn(),
  onSessionExpired: vi.fn(),
}));

const user = { id: "u1", name: "Ada", email: "ada@example.com" } as unknown as User;
const refresh = vi.mocked(api.authApi.refresh);
const login = vi.mocked(api.authApi.login);
const signup = vi.mocked(api.authApi.signup);
const logout = vi.mocked(api.authApi.logout);
const setAccessToken = vi.mocked(api.setAccessToken);
const onSessionExpired = vi.mocked(api.onSessionExpired);

let expire: () => void = () => {};
const unsubscribe = vi.fn();

function Probe() {
  const auth = useAuth();
  return (
    <div>
      <p data-testid="state">
        {auth.loading ? "loading" : auth.user ? `user:${auth.user.email}` : "anon"}
      </p>
      <button onClick={() => auth.login({ email: "ada@example.com", password: "secret1" })}>login</button>
      <button
        onClick={() =>
          auth.signup({ name: "Ada", email: "ada@example.com", password: "secret1" } as never)
        }
      >
        signup
      </button>
      <button onClick={() => auth.logout()}>logout</button>
    </div>
  );
}

function renderProvider(strict = false) {
  const tree = (
    <AuthProvider>
      <Probe />
    </AuthProvider>
  );
  return render(strict ? <StrictMode>{tree}</StrictMode> : tree);
}

const state = () => screen.getByTestId("state").textContent;

// Node's own experimental localStorage global shadows jsdom's here, so use a
// small in-memory Storage to observe what the app writes.
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, String(value)),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("localStorage", memoryStorage());
  unsubscribe.mockReset();
  onSessionExpired.mockImplementation((handler) => {
    expire = handler;
    return unsubscribe;
  });
  logout.mockResolvedValue({ message: "ok" });
});

describe("AuthProvider", () => {
  it("restores the user from refresh on mount, showing loading first", async () => {
    refresh.mockResolvedValue({ accessToken: "tok", user });
    renderProvider();
    expect(state()).toBe("loading");
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    expect(setAccessToken).toHaveBeenCalledWith("tok");
  });

  it("stays signed out when refresh fails twice", async () => {
    refresh.mockRejectedValue(new Error("nope"));
    renderProvider();
    await waitFor(() => expect(state()).toBe("anon"));
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("ends signed out after network errors", async () => {
    refresh.mockRejectedValue(new TypeError("network"));
    renderProvider();
    await waitFor(() => expect(state()).toBe("anon"));
  });

  it("retries refresh once after a first failure", async () => {
    refresh
      .mockRejectedValueOnce(new Error("race"))
      .mockResolvedValueOnce({ accessToken: "tok2", user });
    renderProvider();
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    expect(refresh).toHaveBeenCalledTimes(2);
    expect(setAccessToken).toHaveBeenCalledWith("tok2");
  });

  it("does not call refresh concurrently under StrictMode", async () => {
    refresh.mockResolvedValue({ accessToken: "tok", user });
    renderProvider(true);
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("login stores no user in localStorage and sets the access token", async () => {
    refresh.mockRejectedValue(new Error("no session"));
    login.mockResolvedValue({ message: "ok", user, accessToken: "tok3" });
    renderProvider();
    await waitFor(() => expect(state()).toBe("anon"));
    await userEvent.click(screen.getByText("login"));
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    expect(setAccessToken).toHaveBeenCalledWith("tok3");
    expect(localStorage.getItem("menu-maker-user")).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it("signup creates the account then logs in", async () => {
    refresh.mockRejectedValue(new Error("no session"));
    signup.mockResolvedValue({ message: "ok", user });
    login.mockResolvedValue({ message: "ok", user, accessToken: "tok4" });
    renderProvider();
    await waitFor(() => expect(state()).toBe("anon"));
    await userEvent.click(screen.getByText("signup"));
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    expect(signup).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith({ email: "ada@example.com", password: "secret1" });
    expect(setAccessToken).toHaveBeenCalledWith("tok4");
  });

  it("logout clears user and token", async () => {
    refresh.mockResolvedValue({ accessToken: "tok", user });
    renderProvider();
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    await userEvent.click(screen.getByText("logout"));
    await waitFor(() => expect(state()).toBe("anon"));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(setAccessToken).toHaveBeenLastCalledWith(null);
  });

  it("logout still clears the session when the API call rejects", async () => {
    refresh.mockResolvedValue({ accessToken: "tok", user });
    logout.mockRejectedValue(new Error("offline"));
    renderProvider();
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    await userEvent.click(screen.getByText("logout"));
    await waitFor(() => expect(state()).toBe("anon"));
    expect(setAccessToken).toHaveBeenLastCalledWith(null);
  });

  it("session-expired event signs the user out and unsubscribes on unmount", async () => {
    refresh.mockResolvedValue({ accessToken: "tok", user });
    const { unmount } = renderProvider();
    await waitFor(() => expect(state()).toBe("user:ada@example.com"));
    act(() => expire());
    expect(state()).toBe("anon");
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
