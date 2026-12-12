import type { Intent } from "./types";

const APP_LINKS: Record<string, string> = {
  youtube: "https://m.youtube.com",
  yt: "https://m.youtube.com",
  spotify: "https://open.spotify.com",
  whatsapp: "https://web.whatsapp.com",
  instagram: "https://www.instagram.com",
  insta: "https://www.instagram.com",
  tiktok: "https://www.tiktok.com",
  twitter: "https://x.com",
  x: "https://x.com",
  gmail: "https://mail.google.com",
  mail: "https://mail.google.com",
  maps: "https://maps.google.com",
  google: "https://www.google.com",
  calendar: "https://calendar.google.com",
  photos: "https://photos.google.com",
  drive: "https://drive.google.com",
  github: "https://github.com",
  netflix: "https://www.netflix.com",
  amazon: "https://www.amazon.com",
  reddit: "https://www.reddit.com",
  pinterest: "https://www.pinterest.com",
  linkedin: "https://www.linkedin.com",
  telegram: "https://web.telegram.org",
  discord: "https://discord.com/app",
};

function unitLabel(n: number, rawUnit: string) {
  const base = rawUnit.replace(/s$/, "");
  return `${n} ${base}${n === 1 ? "" : "s"}`;
}

function parseWhen(raw: string, now: number): { dueAt: number; label: string } | null {
  const text = raw.toLowerCase().trim();
  const base = new Date(now);

  const rel = text.match(/^(?:in\s+)?(\d+)\s*(sec|second|seconds|min|minute|minutes|hour|hours|hr|hrs)\b/);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2];
    const ms = /sec/.test(unit) ? n * 1000 : /min/.test(unit) ? n * 60000 : n * 3600000;
    return { dueAt: now + ms, label: `in ${unitLabel(n, unit)}` };
  }

  const at = text.match(/^(tomorrow\s+)?(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/);
  if (at) {
    let hour = Number(at[2]);
    const minute = at[3] ? Number(at[3]) : 0;
    const mer = at[4];
    if (mer === "pm" && hour < 12) hour += 12;
    if (mer === "am" && hour === 12) hour = 0;
    if (!mer && hour <= 7) hour += 12;

    const d = new Date(base);
    if (at[1]) d.setDate(d.getDate() + 1);
    d.setHours(hour, minute, 0, 0);
    if (!at[1] && d.getTime() <= now) d.setDate(d.getDate() + 1);

    return {
      dueAt: d.getTime(),
      label: d.toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" }),
    };
  }

  if (text === "tonight") {
    const d = new Date(base);
    d.setHours(20, 0, 0, 0);
    if (d.getTime() <= now) d.setDate(d.getDate() + 1);
    return { dueAt: d.getTime(), label: "tonight at 8:00 PM" };
  }

  return null;
}

export function parseIntent(input: string, now = Date.now()): Intent | null {
  const text = input.trim();
  const lower = text.toLowerCase();

  if (/^(clear|reset|delete)\b.*\b(chat|history|conversation)\b/.test(lower)) return { type: "clear" };
  if (/^(help|what can you do|commands)\b/.test(lower)) return { type: "help" };

  const hindiRemind = text.match(/^(?:mujhe\s+)?(.+?)\s+(?:yaad dilana|yaad dilao|remind karo)(?:\s+(.+))?$/i);
  if (hindiRemind) {
    const body = hindiRemind[1]?.trim() ?? "";
    const whenRaw = hindiRemind[2]?.trim() ?? "";
    if (body && whenRaw) {
      const when = parseWhen(whenRaw, now);
      if (when) return { type: "reminder", text: body, dueAt: when.dueAt, whenLabel: when.label };
    }
    return { type: "reminder", text: body, dueAt: 0, whenLabel: "" };
  }

  const remind = text.match(/^remind me(?:\s+(?:to|about))?\s+(.+)$/i);
  if (remind) {
    const body = remind[1].trim();
    const split = body.match(/^(.*?)\s+(at|by|in|on)\s+(.+)$/i);
    if (split) {
      const when = parseWhen(`${split[2]} ${split[3]}`, now) ?? parseWhen(split[3], now);
      if (when) {
        return { type: "reminder", text: split[1].trim(), dueAt: when.dueAt, whenLabel: when.label };
      }
    }
    return { type: "reminder", text: body, dueAt: 0, whenLabel: "" };
  }

  const hindiTimer = lower.match(/(?:mujhe\s+|mere liye\s+)?(\d+)\s*(sec|second|seconds|min|minute|minutes|hour|hours)\s*(?:ka|ki|ke)?\s*timer/);
  if (hindiTimer) {
    const n = Number(hindiTimer[1]);
    const unit = hindiTimer[2];
    const ms = /sec/.test(unit) ? n * 1000 : /min/.test(unit) ? n * 60000 : n * 3600000;
    return { type: "timer", ms, label: unitLabel(n, unit) };
  }

  const timer = lower.match(/^(?:set\s+)?(?:a\s+)?(?:timer\s+(?:for\s+)?)?(\d+)\s*(sec|second|seconds|min|minute|minutes|hour|hours)\b(?:\s*(?:ka|ki|ke)?\s*timer)?/);
  if (timer) {
    const n = Number(timer[1]);
    const unit = timer[2];
    const ms = /sec/.test(unit) ? n * 1000 : /min/.test(unit) ? n * 60000 : n * 3600000;
    return { type: "timer", ms, label: unitLabel(n, unit) };
  }

  const hindiOpen = text.match(/^(.+?)\s+(?:kholo|khol do|open karo)$/i);
  if (hindiOpen) {
    const target = hindiOpen[1].trim();
    const key = target.toLowerCase();
    const url = APP_LINKS[key] ?? `https://www.google.com/search?q=${encodeURIComponent(target)}`;
    return { type: "open", target, url };
  }

  const open = text.match(/^(?:open|launch|go to|show me)\s+(.+)$/i);
  if (open) {
    const target = open[1].trim().replace(/[.!?]$/, "");
    const key = target.toLowerCase();
    const url = APP_LINKS[key] ?? `https://www.google.com/search?q=${encodeURIComponent(target)}`;
    return { type: "open", target, url };
  }

  const call = text.match(/^(?:call|dial)\s+(.+)$/i);
  if (call) return { type: "call", target: call[1].trim() };

  if (/\b(reply|respond|draft|text back|message back|dm back)\b/.test(lower)) return null;

  const textMsg = text.match(/^(?:text|message|whatsapp)\s+(.+)$/i);
  if (textMsg) return { type: "text", target: textMsg[1].trim() };

  const forget = text.match(/^(?:forget|delete memory|remove memory)\s+(.+)$/i);
  if (forget) return { type: "forget", text: forget[1].trim() };

  if (/^(remember|note|save)\b/i.test(text) && !/^note\s+(?:to\s+)?self/i.test(text)) {
    const body = text.replace(/^(remember|note|save)\s+(?:that\s+)?/i, "").trim();
    if (body) return { type: "remember", text: body };
  }

  if (/\b(battery|notifications?|device status|phone status|what'?s (?:happening|going on|on|up with) my phone|how'?s my phone|activity|usage)\b/.test(lower)) {
    return { type: "status" };
  }

  return null;
}
