"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import {
  api,
  ApiEnvelope,
  UNAUTHORIZED_EVENT,
} from "@/lib/api-client";
import type {
  LoginPayload,
  RegisterPayload,
  Role,
  User,
} from "@/types";

interface AuthContextValue {
  /** Currently signed-in user, or null when unauthenticated. */
  user: User | null;
  /** True while the initial session restore (/auth/me) is in flight. */
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  /** Re-read the session from the backend (used after profile updates). */
  refreshUser: () => Promise<User | null>;
  /** Merge partial user data after a successful profile update. */
  patchUser: (patch: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Map backend role strings onto the three CareSync roles. */
export function normalizeRole(value: unknown): Role {
  const role = String(value ?? "").toLowerCase();
  if (role === "admin") return "admin";
  if (role === "operator" || role === "doctor" || role === "clinic") {
    return "operator";
  }
  return "user";
}

/** Tolerant user mapper (supports `id` or MongoDB `_id`). */
function mapUser(raw: Partial<User> & Record<string, unknown>): User {
  return {
    id: String(raw.id ?? raw._id ?? ""),
    name: String(raw.name ?? ""),
    email: String(raw.email ?? ""),
    role: normalizeRole(raw.role),
    avatar: (raw.avatar as string | undefined) ?? (raw.profileImage as string | undefined),
    phone: raw.phone as string | undefined,
    bio: raw.bio as string | undefined,
    isVerified: Boolean(raw.isVerified),
    createdAt: raw.createdAt as string | undefined,
  };
}

/** Role-specific dashboard route for navigation guards and menus. */
export function dashboardPathFor(role?: Role): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/patient";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadSession = useCallback(async (): Promise<User | null> => {
    try {
      const res = await api.get<ApiEnvelope<Partial<User>>>("/auth/me");
      const restored = res.data ? mapUser(res.data) : null;
      setUser(restored);
      return restored;
    } catch {
      // 401 (signed out) and network failures both mean "no usable session".
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Defer session restore to a microtask so the effect body itself
    // performs no synchronous state updates.
    const timer = setTimeout(() => {
      void loadSession();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadSession]);

  // The API client raises this event on any 401 response.
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const res = await api.post<ApiEnvelope<Partial<User>>>("/auth/login", payload);
    const signedIn = mapUser(res.data ?? {});
    setUser(signedIn);
    return signedIn;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    // The backend expects its own role enum (`User` / `Operator`) and an
    // `avatar` URL; the BFF forwards this body as-is to POST /auth/register.
    const res = await api.post<ApiEnvelope<Partial<User>>>("/auth/register", {
      name: payload.name,
      email: payload.email,
      password: payload.password,
      role: payload.role === "operator" ? "Operator" : "User",
      ...(payload.profileImage?.startsWith("http")
        ? { avatar: payload.profileImage }
        : {}),
    });
    const created = mapUser(res.data ?? {});
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await api.post("/auth/logout");
    } catch {
      // Even if the backend is unreachable we still clear local auth state.
    } finally {
      setUser(null);
      toast.success("You have been logged out.");
    }
  }, []);

  const patchUser = useCallback((patch: Partial<User>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      refreshUser: loadSession,
      patchUser,
    }),
    [user, isLoading, login, register, logout, loadSession, patchUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
