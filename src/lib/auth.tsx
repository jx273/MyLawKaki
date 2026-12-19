"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Role = "user" | "lawyer" | "admin";
export type User = { name: string; email: string; role?: Role; lawyerId?: string };

type AuthCtx = {
  user: User | null;
  signIn: (u: User) => void;
  signOut: () => void;
  /** Runs `then` now if signed in, otherwise asks the user to sign in first. */
  requireAuth: (then: () => void) => void;
  authOpen: boolean;
  closeAuth: () => void;
  completeAuth: (u: User) => void;
};

const Ctx = createContext<AuthCtx | null>(null);
const KEY = "mlk-user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [pending, setPending] = useState<(() => void) | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setUser(JSON.parse(raw));
    } catch {}
  }, []);

  const signIn = useCallback((u: User) => {
    setUser(u);
    try {
      localStorage.setItem(KEY, JSON.stringify(u));
    } catch {}
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }, []);

  const requireAuth = useCallback(
    (then: () => void) => {
      if (user) then();
      else {
        setPending(() => then);
        setAuthOpen(true);
      }
    },
    [user],
  );

  const completeAuth = useCallback(
    (u: User) => {
      signIn(u);
      setAuthOpen(false);
      const p = pending;
      setPending(null);
      if (p) setTimeout(p, 0);
    },
    [pending, signIn],
  );

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    setPending(null);
  }, []);

  return (
    <Ctx.Provider value={{ user, signIn, signOut, requireAuth, authOpen, closeAuth, completeAuth }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
