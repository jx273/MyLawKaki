import type { CaseBrief } from "./case";

// The browser keeps reversible mappings in memory for the current session.
// Matching a pattern cannot guarantee anonymity in free text.
export type PiiKind = "NRIC" | "PHONE" | "EMAIL" | "ACCOUNT" | "EMPLOYEE" | "EMPLOYER";

export const KIND_LABEL: Record<PiiKind, string> = {
  NRIC: "identification number",
  PHONE: "phone number",
  EMAIL: "email address",
  ACCOUNT: "account number",
  EMPLOYEE: "name",
  EMPLOYER: "company name",
};

export type PiiSession = {
  byValue: Map<string, string>;
  byToken: Map<string, string>;
  counters: Record<PiiKind, number>;
};

export function createSession(): PiiSession {
  return {
    byValue: new Map(),
    byToken: new Map(),
    counters: { NRIC: 0, PHONE: 0, EMAIL: 0, ACCOUNT: 0, EMPLOYEE: 0, EMPLOYER: 0 },
  };
}

type Rule = { kind: PiiKind; re: RegExp; group?: number };

const RULES: Rule[] = [
  { kind: "EMAIL", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  // YYMMDD-PB-###G with a plausible birth date
  { kind: "NRIC", re: /(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])-?\d{2}-?\d{4}(?!\d)/g },
  { kind: "PHONE", re: /(?<!\d)(?:\+?60|0)[-\s]?1\d[-\s]?\d{3,4}[-\s]?\d{4}(?!\d)/g },
  { kind: "PHONE", re: /(?<!\d)0[3-9][-\s]?\d{7,8}(?!\d)/g },
  { kind: "ACCOUNT", re: /(?<![\d-])\d{10,16}(?![\d-])/g },
  {
    kind: "EMPLOYER",
    re: /[A-Z][\w&.'-]*(?:\s+[A-Z][\w&.'-]*){0,4}\s+(?:Sdn\.?\s*Bhd\.?|Berhad|Bhd\.?)/g,
  },
  {
    kind: "EMPLOYEE",
    re: /\b(?:my name is|nama saya)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})/gi,
    group: 1,
  },
];

function tokenFor(kind: PiiKind, value: string, s: PiiSession): string {
  const key = `${kind}:${value.toLowerCase().replace(/[\s-]/g, "")}`;
  const existing = s.byValue.get(key);
  if (existing) return existing;
  s.counters[kind] += 1;
  const token = `[${kind}_${String(s.counters[kind]).padStart(3, "0")}]`;
  s.byValue.set(key, token);
  s.byToken.set(token, value);
  return token;
}

export function maskText(text: string, s: PiiSession): { masked: string; found: PiiKind[] } {
  let out = text;
  const found: PiiKind[] = [];
  for (const rule of RULES) {
    out = out.replace(rule.re, (...args) => {
      const match = args[0] as string;
      const value = rule.group ? (args[rule.group] as string) : match;
      const token = tokenFor(rule.kind, value, s);
      found.push(rule.kind);
      return rule.group ? match.replace(value, token) : token;
    });
  }
  return { masked: out, found };
}

export function restoreText(text: string, s: PiiSession): string {
  return text.replace(/\[(?:NRIC|PHONE|EMAIL|ACCOUNT|EMPLOYEE|EMPLOYER)_\d{3}\]/g, (t) => s.byToken.get(t) ?? t);
}

/** Apply identical privacy choices to the preview, clarification and subsequent chat. */
export function maskForRecipient(
  text: string,
  user: { name: string; email: string } | null | undefined,
  brief: CaseBrief | undefined,
  anonymous = true,
  hideWork = true,
) {
  const terms = [
    user?.email, brief?.client.email,
    ...(anonymous ? [user?.name, brief?.client.name, brief?.client.phone] : []),
    ...(hideWork ? [brief?.employer.name, brief?.employer.address, brief?.employment.position, brief?.employment.salary] : []),
  ].map((term) => term?.trim() ?? "").filter(Boolean).sort((a, b) => b.length - a.length);

  // Mask structured contacts first so a short name cannot split an email address.
  const { masked } = maskText(text, createSession());
  if (!terms.length) return masked;
  const patterns = [...new Set(terms)].map((term) => {
    const literal = term.replace(/[.*+?^$(){}|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    // Latin names must match whole words. Chinese names often have no spaces.
    const before = /^[a-z]/i.test(term) ? "(?<![a-z])" : "";
    const after = /[a-z]$/i.test(term) ? "(?![a-z])" : "";
    return before + literal + after;
  });
  return masked.replace(new RegExp(patterns.join("|"), "gi"), "[Hidden]");
}
