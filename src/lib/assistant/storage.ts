import type { MemoryFact, Message, Reminder, Settings } from "./types";
import { DEFAULT_SETTINGS } from "./types";

const PREFIX = "nova.v1.";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

export const store = {
  messages: {
    get: () => read<Message[]>("messages", []),
    set: (v: Message[]) => write("messages", v),
  },
  memory: {
    get: () => read<MemoryFact[]>("memory", []),
    set: (v: MemoryFact[]) => write("memory", v),
  },
  reminders: {
    get: () => read<Reminder[]>("reminders", []),
    set: (v: Reminder[]) => write("reminders", v),
  },
  settings: {
    get: () => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>("settings", {}) }),
    set: (v: Settings) => write("settings", v),
  },
  activity: {
    get: () => read<{ id: string; title: string; detail?: string; at: number; kind: "info" | "success" | "warn" }[]>("activity", []),
    set: (v: { id: string; title: string; detail?: string; at: number; kind: "info" | "success" | "warn" }[]) => write("activity", v),
  },
};

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

const MEMORY_RULES: { re: RegExp; build: (m: RegExpMatchArray) => string }[] = [
  { re: /\bmy name is ([a-z][a-z .'-]{1,40})/i, build: (m) => `My name is ${m[1].trim()}` },
  { re: /\bcall me ([a-z][a-z .'-]{1,30})/i, build: (m) => `Call me ${m[1].trim()}` },
  { re: /\bi(?:'m| am) (?:a|an) ([a-z][a-z ]{2,40})/i, build: (m) => `I am a ${m[1].trim()}` },
  { re: /\bi work (?:as|at|in) ([a-z0-9][a-z0-9 &.,'-]{2,50})/i, build: (m) => `I work ${m[0].replace(/^i /i, "")}` },
  { re: /\bi (?:like|love|enjoy) ([a-z0-9][a-z0-9 &.,'-]{2,50})/i, build: (m) => `I ${m[0].split(" ")[1].toLowerCase()} ${m[1].trim()}` },
  { re: /\bi (?:hate|dislike|can't stand) ([a-z0-9][a-z0-9 &.,'-]{2,50})/i, build: (m) => `I ${m[0].split(" ")[1].toLowerCase()} ${m[1].trim()}` },
  { re: /\bmy (?:birthday|bday) is ([a-z0-9 ,/'-]{2,40})/i, build: (m) => `My birthday is ${m[1].trim()}` },
  { re: /\bremember (?:that )?(.{3,120})/i, build: (m) => m[1].trim().replace(/[.!?]$/, "") },
];

export function extractMemory(text: string): string[] {
  const found: string[] = [];
  for (const rule of MEMORY_RULES) {
    const m = text.match(rule.re);
    if (m) found.push(rule.build(m));
  }
  return Array.from(new Set(found));
}

export function memorySummary(facts: MemoryFact[], limit = 12) {
  return facts
    .slice(0, limit)
    .map((f) => `- ${f.text}`)
    .join("\n");
}
