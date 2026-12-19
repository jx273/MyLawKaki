export type Source = {
  id: string;
  act: string;
  label: string;
  excerpt: string;
  url: string;
  demo?: boolean;
};

export type MaskedSummary = { kind: string; label: string; count: number };

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  masked?: MaskedSummary[];
  sources?: Source[];
  streaming?: boolean;
  rating?: "up" | "down";
};
