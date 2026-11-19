import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  authApi,
  onSessionExpired,
  setAccessToken,
  type Credentials,
  type SignupInput,
} from "./api";
import type { User } from "./types";

const RESTORE_RETRY_MS = 300;

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signup: (input: SignupInput) => Promise<void>;
  login: (input: Credentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Shared so StrictMode's double-mounted effect (or two providers) never fires
// two concurrent /auth/refresh calls with the same cookie.
let restoreInFlight: Promise<User | null> | null = null;

async function attemptRefresh(): Promise<User | null> {
  try {
    const result = await authApi.refresh();
    setAccessToken(result.accessToken);
    return result.user;
  } catch {
    return null;
  }
}

function restoreSession(): Promise<User | null> {
  if (!restoreInFlight) {
    restoreInFlight = (async () => {
      const first = await attemptRefresh();
      if (first) return first;
      // One retry covers a second tab racing on the same refresh cookie.
      await new Promise((resolve) => setTimeout(resolve, RESTORE_RETRY_MS));
      return attemptRefresh();
    })().finally(() => {
      restoreInFlight = null;
    });
  }
  return restoreInFlight;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void restoreSession().then((restored) => {
      if (!active) return;
      setUser(restored);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null);
      }),
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async signup(input) {
        await authApi.signup(input);
        const result = await authApi.login({
          email: input.email,
          password: input.password,
        });
        setAccessToken(result.accessToken);
        setUser(result.user);
      },
      async login(input) {
        const result = await authApi.login(input);
        setAccessToken(result.accessToken);
        setUser(result.user);
      },
      async logout() {
        try {
          await authApi.logout();
        } catch {
          // Clear the local session even if the API call fails.
        }
        setAccessToken(null);
        setUser(null);
      },
    }),
    [user, loading],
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
