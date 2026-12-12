export type Role = "user" | "assistant";

export type Tone = "genz" | "chill" | "pro";

export type VoiceStyle = "thor" | "natural";

export type Message = {
  id: string;
  role: Role;
  content: string;
  at: number;
  kind?: "command";
  pending?: boolean;
  image?: string;
};

export type MemoryFact = {
  id: string;
  text: string;
  at: number;
};

export type Reminder = {
  id: string;
  text: string;
  dueAt: number;
  done: boolean;
};

export type ActivityKind = "info" | "success" | "warn";

export type ActivityItem = {
  id: string;
  title: string;
  detail?: string;
  at: number;
  kind: ActivityKind;
};

export type Settings = {
  tone: Tone;
  speak: boolean;
  voiceUnlock: boolean;
  voiceprint: number[] | null;
  pin: string | null;
  name: string | null;
  onboarded: boolean;
  aiBaseUrl: string | null;
  language: string;
  voiceStyle: VoiceStyle;
};

export const DEFAULT_SETTINGS: Settings = {
  tone: "genz",
  speak: true,
  voiceUnlock: false,
  voiceprint: null,
  pin: null,
  name: null,
  onboarded: false,
  aiBaseUrl: null,
  language: "en-IN",
  voiceStyle: "thor",
};

export type Intent =
  | { type: "reminder"; text: string; dueAt: number; whenLabel: string }
  | { type: "timer"; ms: number; label: string }
  | { type: "open"; target: string; url: string }
  | { type: "call"; target: string }
  | { type: "text"; target: string }
  | { type: "remember"; text: string }
  | { type: "forget"; text: string }
  | { type: "status" }
  | { type: "clear" }
  | { type: "help" };
