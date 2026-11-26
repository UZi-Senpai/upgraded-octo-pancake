"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError, getToken, setToken } from "@/lib/api";
import type { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (login: string, password: string) => Promise<User>;
  signup: (data: Record<string, unknown>) => Promise<User>;
  logout: () => void;
  refresh: () => Promise<void>;
  setUser: (u: User) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(
    (): Promise<User | null> =>
      getToken()
        ? api<User>("/auth/me").catch((e) => {
            if (e instanceof ApiError && (e.status === 401 || e.status === 403)) setToken(null);
            return null;
          })
        : Promise.resolve(null),
    []
  );

  const refresh = useCallback(async () => setUser(await fetchMe()), [fetchMe]);

  useEffect(() => {
    fetchMe()
      .then(setUser)
      .finally(() => setLoading(false));
  }, [fetchMe]);

  const login = async (loginId: string, password: string) => {
    const { access_token } = await api<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: { login: loginId, password },
    });
    setToken(access_token);
    const me = await api<User>("/auth/me");
    setUser(me);
    return me;
  };

  const signup = async (data: Record<string, unknown>) => {
    const { access_token } = await api<{ access_token: string }>("/auth/signup", { method: "POST", body: data });
    setToken(access_token);
    const me = await api<User>("/auth/me");
    setUser(me);
    return me;
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refresh, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
