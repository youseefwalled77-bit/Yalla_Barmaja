"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AuthUser = {
  id: number;
  role: string;
  name: string;
  grade: string | null;
  track: string | null;
  studentPhone: string | null;
  guardianPhone: string | null;
};

const Ctx = createContext<{ user: AuthUser | null; refresh: () => Promise<void>; logout: () => Promise<void> } | null>(null);

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside provider");
  return v;
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const json = res.ok ? await res.json() : null;
      setUser(json?.user ?? null);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, refresh, logout }}>{children}</Ctx.Provider>;
}
