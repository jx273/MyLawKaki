"use client";

import { pairedUser, enterPair, exitPair, pollPair } from "./paired";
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

  const [ready,setReady]=useState<"loading"|"ready"|"failed">("loading");
  const [warning,warn]=useState("");
  useEffect(() => {
    let active=true;
    let stop:(()=>void)|undefined;
    const status=(event:Event)=>warn((event as CustomEvent<string>).detail);
    window.addEventListener("paired-status",status);
    enterPair().then(ok=>{
      if(!active) return;
      if(!ok){ setReady("failed"); return; }
      if(pairedUser()) {
        setUser(pairedUser()!);
        stop=pollPair();
      } else {
        const raw=localStorage.getItem(KEY);
        if(raw) setUser(JSON.parse(raw));
      }
      setReady("ready");
    }).catch(()=>setReady("failed"));
    return ()=>{ active=false; stop?.(); window.removeEventListener("paired-status",status); };
  }, []);

  const signIn = useCallback((u: User) => {
    if(pairedUser()) return;
    setUser(u);
    try {
      localStorage.setItem(KEY, JSON.stringify(u));
    } catch {}
  }, []);

  const signOut = useCallback(() => {
    if(pairedUser()) return exitPair();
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

  if(ready==="loading") return null;
  if(ready==="failed") return <main className="mx-auto max-w-md p-8">Unable to open this demo invitation. <button onClick={exitPair} className="underline">Return to local demo</button></main>;
  return (
    <Ctx.Provider value={{ user, signIn, signOut, requireAuth, authOpen, closeAuth, completeAuth }}>
      {warning && <div role="alert" className="fixed inset-x-0 top-0 z-[200] bg-red-800 p-3 text-center text-sm text-white">{warning} <button onClick={()=>location.reload()} className="underline">Reload</button></div>}
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
