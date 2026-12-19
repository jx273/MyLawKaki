"use client";

import { useAuth } from "./auth";
import { useStored } from "./store";

export function accountKey(key: string, email?: string) {
  return `${key}:${email?.trim().toLowerCase() || "guest"}`;
}

export function useAccountStored<T>(key: string, initial: T) {
  const { user } = useAuth();
  return useStored(accountKey(key, user?.email), initial);
}
