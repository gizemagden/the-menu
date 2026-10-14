import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi, type Credentials, type SignupInput } from "./api";
import type { User } from "./types";

const SESSION_KEY = "menu-maker-user";

type AuthContextValue = {
  user: User | null;
  signup: (input: SignupInput) => Promise<void>;
  login: (input: Credentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readStoredUser);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      async signup(input) {
        await authApi.signup(input);
        const result = await authApi.login({
          email: input.email,
          password: input.password,
        });
        localStorage.setItem(SESSION_KEY, JSON.stringify(result.user));
        setUser(result.user);
      },
      async login(input) {
        const result = await authApi.login(input);
        localStorage.setItem(SESSION_KEY, JSON.stringify(result.user));
        setUser(result.user);
      },
      async logout() {
        if (user) {
          try {
            await authApi.logout(user.email);
          } catch {
            // Clear the local session even if the API call fails.
          }
        }
        localStorage.removeItem(SESSION_KEY);
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
