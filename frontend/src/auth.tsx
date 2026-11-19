import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import { SESSION_REFRESH_RETRY_MS } from "./sessionRetry";
import type { User } from "./types";

type Restored = { accessToken: string; user: User } | null;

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
let restoreInFlight: Promise<Restored> | null = null;

async function attemptRefresh(): Promise<Restored> {
  try {
    return await authApi.refresh();
  } catch {
    return null;
  }
}

function restoreSession(): Promise<Restored> {
  if (!restoreInFlight) {
    restoreInFlight = (async () => {
      const first = await attemptRefresh();
      if (first) return first;
      // One retry covers a second tab racing on the same refresh cookie.
      await new Promise((resolve) => setTimeout(resolve, SESSION_REFRESH_RETRY_MS));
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
  // Set once login/signup/logout/session-expiry happens; a late restore result
  // must then not override it. Per provider instance on purpose.
  const mutated = useRef(false);

  function applyExplicit(next: User | null, token: string | null) {
    mutated.current = true;
    setAccessToken(token);
    setUser(next);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    void restoreSession().then((restored) => {
      if (!active) return;
      if (!mutated.current && restored) {
        setAccessToken(restored.accessToken);
        setUser(restored.user);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () =>
      onSessionExpired(() => {
        mutated.current = true;
        setUser(null);
        setLoading(false);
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
        applyExplicit(result.user, result.accessToken);
      },
      async login(input) {
        const result = await authApi.login(input);
        applyExplicit(result.user, result.accessToken);
      },
      async logout() {
        try {
          await authApi.logout();
        } catch {
          // Clear the local session even if the API call fails.
        }
        applyExplicit(null, null);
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
