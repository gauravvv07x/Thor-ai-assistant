"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseIntent } from "@/lib/assistant/commands";
import { localReply } from "@/lib/assistant/brain";
import { extractMemory, store, uid } from "@/lib/assistant/storage";
import type {
  ActivityItem,
  Intent,
  MemoryFact,
  Message,
  Reminder,
  Settings,
  Tone,
} from "@/lib/assistant/types";
import { DEFAULT_SETTINGS } from "@/lib/assistant/types";
import { useSpeechSynthesis } from "@/hooks/use-speech";
import {
  isNativeApp,
  nativeThor,
  type NativeNotification,
  type NativeStats,
  type NativeStatus,
} from "@/lib/native/thor-native";

function now() {
  return Date.now();
}

export function useAssistant() {
  const [ready, setReady] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [memory, setMemory] = useState<MemoryFact[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [thinking, setThinking] = useState(false);
  const [mode, setMode] = useState<"ai" | "local" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [nativeStatus, setNativeStatus] = useState<NativeStatus | null>(null);
  const [nativeStats, setNativeStats] = useState<NativeStats | null>(null);
  const [nativeNotifications, setNativeNotifications] = useState<NativeNotification[]>([]);
  const [nativeBusy, setNativeBusy] = useState(false);
  const [nativeError, setNativeError] = useState<string | null>(null);

  const messagesRef = useRef<Message[]>([]);
  const memoryRef = useRef<MemoryFact[]>([]);
  const remindersRef = useRef<Reminder[]>([]);
  const notificationsRef = useRef<NativeNotification[]>([]);
  const statsRef = useRef<NativeStats | null>(null);
  const settingsRef = useRef<Settings>(DEFAULT_SETTINGS);
  const firedRef = useRef<Set<string>>(new Set());
  const {
    speak,
    speaking,
    cancel: cancelSpeech,
    supported: ttsSupported,
    preview: previewVoice,
  } = useSpeechSynthesis({ language: settings.language, style: settings.voiceStyle });

  messagesRef.current = messages;
  notificationsRef.current = nativeNotifications;
  statsRef.current = nativeStats;
  memoryRef.current = memory;
  remindersRef.current = reminders;
  settingsRef.current = settings;

  useEffect(() => {
    setMessages(store.messages.get());
    setMemory(store.memory.get());
    setReminders(store.reminders.get());
    setActivity(store.activity.get());
    const saved = store.settings.get();
    setSettings(saved);
    setLocked(Boolean(saved.voiceUnlock));
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) store.messages.set(messages);
  }, [messages, ready]);
  useEffect(() => {
    if (ready) store.memory.set(memory);
  }, [memory, ready]);
  useEffect(() => {
    if (ready) store.reminders.set(reminders);
  }, [reminders, ready]);
  useEffect(() => {
    if (ready) store.activity.set(activity);
  }, [activity, ready]);
  useEffect(() => {
    if (ready) store.settings.set(settings);
  }, [settings, ready]);

  const addActivity = useCallback((item: Omit<ActivityItem, "id" | "at">) => {
    setActivity((prev) => [{ ...item, id: uid(), at: now() }, ...prev].slice(0, 60));
  }, []);

  const addMemory = useCallback((text: string, source: "auto" | "manual" = "manual") => {
    const clean = text.trim();
    if (!clean) return false;
    if (memoryRef.current.some((f) => f.text.toLowerCase() === clean.toLowerCase())) return false;
    setMemory((prev) =>
      prev.some((f) => f.text.toLowerCase() === clean.toLowerCase())
        ? prev
        : [{ id: uid(), text: clean, at: now() }, ...prev],
    );
    addActivity({ title: "Memory saved", detail: clean, kind: source === "auto" ? "success" : "info" });
    return true;
  }, [addActivity]);

  const removeMemory = useCallback((id: string) => {
    setMemory((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const pushAssistant = useCallback((content: string, kind?: "command") => {
    const msg: Message = { id: uid(), role: "assistant", content, at: now(), kind };
    setMessages((prev) => [...prev, msg]);
    if (settingsRef.current.speak) speak(content);
    return msg;
  }, [speak]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const runIntent = useCallback(
    (intent: Intent, original: string) => {
      switch (intent.type) {
        case "reminder": {
          if (!intent.dueAt) {
            pushAssistant(
              `okay "${intent.text}" — when should i remind you? try "remind me to ${intent.text || "stretch"} at 6pm"`,
              "command",
            );
            return;
          }
          const reminder: Reminder = { id: uid(), text: intent.text, dueAt: intent.dueAt, done: false };
          setReminders((prev) => [reminder, ...prev]);
          addActivity({ title: "Reminder created", detail: `${intent.text} · ${intent.whenLabel}`, kind: "success" });
          pushAssistant(`gotchu ⏰ i'll ping you to "${intent.text}" ${intent.whenLabel}`, "command");
          if (typeof Notification !== "undefined" && Notification.permission === "default") {
            Notification.requestPermission().catch(() => undefined);
          }
          return;
        }
        case "timer": {
          const reminder: Reminder = {
            id: uid(),
            text: `Timer · ${intent.label}`,
            dueAt: now() + intent.ms,
            done: false,
          };
          setReminders((prev) => [reminder, ...prev]);
          addActivity({ title: "Timer started", detail: intent.label, kind: "info" });
          pushAssistant(`timer's running for ${intent.label} ⏱️ i'll shout when it's done`, "command");
          return;
        }
        case "open": {
          addActivity({ title: "Opened app", detail: intent.target, kind: "info" });
          const opened = window.open(intent.url, "_blank", "noopener,noreferrer");
          pushAssistant(
            opened
              ? `opening ${intent.target} for you → ${intent.url}`
              : `your browser blocked the popup 🥲 open this yourself: ${intent.url}`,
            "command",
          );
          return;
        }
        case "call": {
          const digits = intent.target.replace(/[^\d+]/g, "");
          addActivity({ title: "Call started", detail: intent.target, kind: "info" });
          pushAssistant(`calling ${intent.target} 📞`, "command");
          if (isNativeApp()) {
            void nativeThor.dial(digits || intent.target).catch(() => undefined);
          } else {
            window.location.href = `tel:${digits || intent.target}`;
          }
          return;
        }
        case "text": {
          const digits = intent.target.replace(/[^\d+]/g, "");
          addActivity({ title: "Message draft", detail: intent.target, kind: "info" });
          pushAssistant(`opening messages for ${intent.target} 💬`, "command");
          if (isNativeApp()) {
            void nativeThor.sendSms(digits || intent.target).catch(() => undefined);
          } else {
            window.location.href = digits ? `sms:${digits}` : "sms:";
          }
          return;
        }
        case "remember": {
          const added = addMemory(intent.text);
          pushAssistant(
            added ? `locked in 🧠 i'll remember: "${intent.text}"` : `i already had that one saved 🧠`,
            "command",
          );
          return;
        }
        case "forget": {
          const match = memoryRef.current.find((f) =>
            f.text.toLowerCase().includes(intent.text.toLowerCase()),
          );
          if (match) {
            removeMemory(match.id);
            pushAssistant(`done, forgot "${match.text}" 🫡`, "command");
          } else {
            pushAssistant(`couldn't find a memory matching "${intent.text}"`, "command");
          }
          return;
        }
        case "status": {
          const pending = remindersRef.current.filter((r) => !r.done);
          const next = pending.sort((a, b) => a.dueAt - b.dueAt)[0];
          const bits = [
            `${pending.length} pending reminder${pending.length === 1 ? "" : "s"}`,
            next ? `next up: ${next.text} at ${new Date(next.dueAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "nothing scheduled",
            `${memoryRef.current.length} thing${memoryRef.current.length === 1 ? "" : "s"} remembered`,
          ];
          const stats = statsRef.current;
          if (stats) {
            bits.unshift(
              `battery ${stats.batteryLevel}%${stats.charging ? " and charging" : ""}`,
              `network: ${stats.networkType}`,
            );
          }
          const feed = notificationsRef.current.slice(0, 6);
          const feedLines = feed.length
            ? `\n\nlatest notifications:\n${feed
                .map((n) => `• ${n.app}: ${[n.title, n.text].filter(Boolean).join(" — ").slice(0, 90)}`)
                .join("\n")}`
            : nativeStatus
              ? "\n\nno notifications captured yet — check that Thor has notification access."
              : "\n\nfor live device stuff, install the Android app so I can read notifications.";

          pushAssistant(`here's your rundown 📱\n\n• ${bits.join("\n• ")}${feedLines}`, "command");
          return;
        }
        case "clear": {
          clearChat();
          pushAssistant("fresh start ✨ chat cleared", "command");
          return;
        }
        case "help": {
          pushAssistant(
            `here's what i can do 💫\n\n• "remind me to call mom at 6pm"\n• "set a timer for 10 minutes"\n• "open youtube"\n• "remember my wifi password is ..."\n• "what's on my phone"\n• or just talk to me`,
            "command",
          );
          return;
        }
        default:
          pushAssistant(original, "command");
      }
    },
    [addActivity, addMemory, clearChat, pushAssistant, removeMemory],
  );

  const send = useCallback(
    async (raw: string, image?: string) => {
      const text = raw.trim();
      if ((!text && !image) || thinking) return;
      setError(null);

      const userMsg: Message = { id: uid(), role: "user", content: text, at: now(), image };
      setMessages((prev) => [...prev, userMsg]);

      const intent = image ? null : parseIntent(text);
      if (intent?.type !== "remember") {
        for (const fact of extractMemory(text)) addMemory(fact, "auto");
      }
      if (intent) {
        runIntent(intent, text);
        return;
      }

      const assistantId = uid();
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "", at: now(), pending: true },
      ]);
      setThinking(true);

      const history = [...messagesRef.current, userMsg]
        .filter((m) => (m.content.trim() || m.image) && !m.pending)
        .map((m) => {
          if (!m.image) return { role: m.role, content: m.content };
          const parts: Array<
            { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }
          > = [];
          if (m.content.trim()) parts.push({ type: "text", text: m.content });
          parts.push({ type: "image_url", image_url: { url: m.image } });
          return { role: m.role, content: parts };
        });

      try {
        const base = settingsRef.current.aiBaseUrl?.trim().replace(/\/$/, "") ?? "";
        if (isNativeApp() && !base) throw new Error("offline");
        const res = await fetch(`${base}/api/chat`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history,
            memory: memoryRef.current,
            tone: settingsRef.current.tone,
            name: settingsRef.current.name,
            language: settingsRef.current.language,
          }),
        });

        if (!res.ok || !res.body) throw new Error("bad response");
        const serverMode = res.headers.get("x-assistant-mode");
        setMode(serverMode === "ai" ? "ai" : "local");

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: acc } : m)),
          );
        }
        acc += decoder.decode();
        if (!acc.trim()) throw new Error("empty");

        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: acc, pending: false } : m)),
        );
        if (settingsRef.current.speak) speak(acc);
      } catch {
        const fallback = image
          ? "i can see you sent a photo 📸 but i can't read images right now. tell me what's in it and i'll help."
          : localReply(text, {
              tone: settingsRef.current.tone,
              name: settingsRef.current.name,
              memory: memoryRef.current,
              now: now(),
            });
        setMode("local");
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId ? { ...m, content: fallback, pending: false } : m,
          ),
        );
        if (settingsRef.current.speak) speak(fallback);
        if (!isNativeApp() || settingsRef.current.aiBaseUrl) {
          setError("Couldn't reach the AI service — replied with the offline brain.");
        }
      } finally {
        setThinking(false);
      }
    },
    [addMemory, runIntent, speak, thinking],
  );

  const refreshNative = useCallback(async () => {
    if (!isNativeApp()) return;
    setNativeBusy(true);
    setNativeError(null);
    try {
      const [status, stats, feed] = await Promise.all([
        nativeThor.getStatus(),
        nativeThor.getDeviceStats(),
        nativeThor.getNotifications(30),
      ]);
      setNativeStatus(status);
      setNativeStats(stats);
      setNativeNotifications(feed.notifications ?? []);
    } catch {
      setNativeError("Couldn't reach the phone bridge. Reopen Thor and try again.");
    } finally {
      setNativeBusy(false);
    }
  }, []);

  const connectPhone = useCallback(async () => {
    if (!isNativeApp()) return;
    try {
      await nativeThor.openNotificationSettings();
    } catch {
      setNativeError("Couldn't open Android settings. Open Settings › Notifications › Device & app notifications.");
    }
  }, []);

  useEffect(() => {
    if (!ready || !isNativeApp()) return;
    let cancelled = false;
    const load = async () => {
      if (cancelled) return;
      await refreshNative();
    };
    void load();
    const id = window.setInterval(load, 20000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ready, refreshNative]);

  useEffect(() => {
    const check = () => {
      const due = remindersRef.current.filter((r) => !r.done && r.dueAt <= now());
      if (!due.length) return;
      for (const r of due) {
        if (firedRef.current.has(r.id)) continue;
        firedRef.current.add(r.id);
        setReminders((prev) => prev.map((x) => (x.id === r.id ? { ...x, done: true } : x)));
        addActivity({ title: "Reminder due", detail: r.text, kind: "warn" });
        pushAssistant(`⏰ heads up: ${r.text}`, "command");
        if (typeof Notification !== "undefined" && Notification.permission === "granted") {
          try {
            new Notification("Thor", { body: r.text });
          } catch {
            /* ignore */
          }
        }
      }
    };
    const id = window.setInterval(check, 10000);
    return () => window.clearInterval(id);
  }, [addActivity, pushAssistant]);

  const completeReminder = useCallback((id: string) => {
    setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r)));
  }, []);

  const removeReminder = useCallback((id: string) => {
    setReminders((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const unlock = useCallback(() => {
    setLocked(false);
    cancelSpeech();
  }, [cancelSpeech]);

  const lock = useCallback(() => setLocked(true), []);

  const setTone = useCallback((tone: Tone) => updateSettings({ tone }), [updateSettings]);

  return {
    ready,
    messages,
    memory,
    reminders,
    activity,
    settings,
    thinking,
    speaking,
    ttsSupported,
    previewVoice,
    mode,
    error,
    locked,
    send,
    addMemory,
    removeMemory,
    completeReminder,
    removeReminder,
    updateSettings,
    setTone,
    clearChat,
    clearError: () => setError(null),
    unlock,
    lock,
    cancelSpeech,
    nativeStatus,
    nativeStats,
    nativeNotifications,
    nativeBusy,
    nativeError,
    refreshNative,
    connectPhone,
    clearNativeError: () => setNativeError(null),
  };
}

export type Assistant = ReturnType<typeof useAssistant>;
