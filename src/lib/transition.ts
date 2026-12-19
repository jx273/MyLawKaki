"use client";

import { flushSync } from "react-dom";

/** Runs a state change inside a View Transition when the browser supports it and motion is allowed. */
export function withTransition(fn: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(() => flushSync(fn));
  else fn();
}
