"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  /** Resolves `true` only when the sign-out request actually succeeded. */
  logout: () => Promise<boolean>;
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
  const queryClient = useQueryClient();
  /** Id behind the current auth state — drives account-switch detection. */
  const userIdRef = useRef<string | null>(null);

  /**
   * Drop every cached query (and anything still in flight) whenever the
   * authenticated identity changes, so a previous account's responses can
   * never populate the cache of the next one.
   */
  const applySession = useCallback(
    async (next: User | null, options: { force?: boolean } = {}) => {
      const nextId = next?.id ?? null;
      if (options.force || nextId !== userIdRef.current) {
        userIdRef.current = nextId;
        // Abort in-flight requests first, then remove cached queries —
        // a late response belongs to a query instance that no longer exists.
        await queryClient.cancelQueries();
        queryClient.clear();
      }
      setUser(next);
    },
    [queryClient],
  );

  const loadSession = useCallback(async (): Promise<User | null> => {
    try {
      const res = await api.get<ApiEnvelope<Partial<User>>>("/auth/me");
      const restored = res.data ? mapUser(res.data) : null;
      await applySession(restored);
      return restored;
    } catch {
      // 401 (signed out) and network failures both mean "no usable session".
      await applySession(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [applySession]);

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
    const onUnauthorized = () => {
      void applySession(null, { force: true });
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [applySession]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<User> => {
      const res = await api.post<ApiEnvelope<Partial<User>>>(
        "/auth/login",
        payload,
      );
      const signedIn = mapUser(res.data ?? {});
      // Establishing a session always starts from an empty cache.
      await applySession(signedIn, { force: true });
      return signedIn;
    },
    [applySession],
  );

  const register = useCallback(
    async (payload: RegisterPayload): Promise<User> => {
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
      await applySession(created, { force: true });
      return created;
    },
    [applySession],
  );

  const logout = useCallback(async (): Promise<boolean> => {
    try {
      await api.post("/auth/logout");
    } catch {
      // The sign-out request failed (offline / server error): the session
      // cookie is likely still valid, so keep the user signed in and say so
      // instead of pretending the logout succeeded.
      toast.error(
        "Sign-out failed — you are still signed in. Please try again.",
      );
      return false;
    }
    await applySession(null, { force: true });
    toast.success("You have been logged out.");
    return true;
  }, [applySession]);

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
