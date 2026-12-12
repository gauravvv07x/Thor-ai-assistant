"use client";

import { useState } from "react";
import {
  BellRing,
  Languages,
  Play,
  AudioLines,
  Download,
  Fingerprint,
  KeyRound,
  Mic,
  Plus,
  Smartphone,
  Sparkles,
  Trash2,
  Volume2,
} from "lucide-react";
import { isNativeApp } from "@/lib/native/thor-native";
import { LANGUAGES } from "@/lib/assistant/languages";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useVoiceprint } from "@/hooks/use-voiceprint";
import { hashPin } from "@/lib/assistant/pin";
import type { Assistant } from "@/hooks/use-assistant";
import type { Tone } from "@/lib/assistant/types";
import { cn } from "@/lib/utils";

const TONES: { value: Tone; label: string; hint: string }[] = [
  { value: "genz", label: "Gen Z", hint: "Slangy, playful" },
  { value: "chill", label: "Chill", hint: "Calm, friendly" },
  { value: "pro", label: "Pro", hint: "Concise, formal" },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-b py-5 last:border-b-0">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SettingsView({
  assistant,
  onOpenPermissions,
}: {
  assistant: Assistant;
  onOpenPermissions: () => void;
}) {
  const {
    settings,
    memory,
    addMemory,
    removeMemory,
    updateSettings,
    setTone,
    clearChat,
    nativeStatus,
    nativeNotifications,
    nativeBusy,
    refreshNative,
    connectPhone,
    previewVoice,
  } = assistant;
  const voiceprint = useVoiceprint();
  const [nameDraft, setNameDraft] = useState(settings.name ?? "");
  const [serverDraft, setServerDraft] = useState(settings.aiBaseUrl ?? "");
  const [serverMsg, setServerMsg] = useState<string | null>(null);
  const [factDraft, setFactDraft] = useState("");
  const [pinDraft, setPinDraft] = useState("");
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [voiceMsg, setVoiceMsg] = useState<string | null>(null);

  const enroll = async () => {
    setVoiceMsg(null);
    const vector = await voiceprint.capture();
    if (!vector) return;
    updateSettings({ voiceprint: vector, voiceUnlock: true });
    setVoiceMsg("Voice saved. Thor will ask you to speak on next open.");
  };

  const toggleVoiceLock = async (on: boolean) => {
    if (on && !settings.voiceprint) {
      await enroll();
      return;
    }
    updateSettings({ voiceUnlock: on });
  };

  const savePin = async () => {
    const pin = pinDraft.trim();
    if (pin.length < 4) {
      setPinMsg("Use at least 4 digits.");
      return;
    }
    const hash = await hashPin(pin);
    updateSettings({ pin: hash });
    setPinDraft("");
    setPinMsg("PIN saved as a backup unlock.");
  };

  const saveName = () => {
    const name = nameDraft.trim();
    updateSettings({ name: name || null });
    for (const fact of memory) {
      if (/^call me\b/i.test(fact.text)) removeMemory(fact.id);
    }
    if (name) addMemory(`Call me ${name}`);
  };

  return (
    <section className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
      <Section title="Your name" description="Thor uses it when talking to you.">
        <div className="flex gap-2">
          <Input
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="What should I call you?"
            aria-label="Your name"
            className="h-10"
          />
          <Button variant="secondary" onClick={saveName} className="h-10">
            Save
          </Button>
        </div>
      </Section>

      <Section
        title="AI server"
        description="Where Thor sends chats. Leave empty to use the offline brain."
      >
        <div className="flex gap-2">
          <Input
            value={serverDraft}
            onChange={(e) => {
              setServerDraft(e.target.value);
              setServerMsg(null);
            }}
            placeholder="https://your-thor-server.com"
            aria-label="AI server URL"
            inputMode="url"
            autoCapitalize="none"
            autoComplete="off"
            className="h-10"
          />
          <Button
            variant="secondary"
            className="h-10"
            onClick={() => {
              const value = serverDraft.trim().replace(/\/$/, "");
              updateSettings({ aiBaseUrl: value || null });
              setServerMsg(value ? "Saved. Chats will go through that server." : "Cleared. Using the offline brain.");
            }}
          >
            Save
          </Button>
        </div>
        {serverMsg && <p className="text-xs text-muted-foreground">{serverMsg}</p>}
      </Section>

      <Section title="Language" description="Thor listens and replies in this language.">
        <Select
          value={settings.language}
          onValueChange={(value) => updateSettings({ language: value })}
        >
          <SelectTrigger aria-label="Assistant language" className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                <span className="flex w-full items-center justify-between gap-3">
                  <span>{lang.label}</span>
                  <span className="text-xs text-muted-foreground">{lang.native}</span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-[11px] text-muted-foreground">
          Voice input, spoken replies and AI answers use this. Offline replies are English and Hindi;
          other languages need the AI server.
        </p>
      </Section>

      <Section title="Voice style" description="How Thor sounds when speaking.">
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: "thor" as const, label: "Thor", hint: "Deep, slow, commanding" },
            { value: "natural" as const, label: "Natural", hint: "Normal assistant voice" },
          ].map((option) => {
            const active = settings.voiceStyle === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => updateSettings({ voiceStyle: option.value })}
                aria-pressed={active}
                className={cn(
                  "rounded-xl border px-2.5 py-2.5 text-left transition-colors",
                  active ? "border-brand bg-brand/10" : "bg-card hover:bg-accent",
                )}
              >
                <span className="flex items-center gap-1.5 text-sm font-medium">
                  <AudioLines className="size-3.5" />
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">{option.hint}</span>
              </button>
            );
          })}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => previewVoice()}
          disabled={!assistant.ttsSupported}
        >
          <Play className="size-3.5" />
          Hear the voice
        </Button>
        <p className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Thor uses your device&apos;s deepest available voice at a lower pitch and slower pace. A true
          Marvel Thor voice clone needs a custom voice model — browsers and system TTS can&apos;t
          reproduce an actor&apos;s voice.
        </p>
      </Section>

      <Section title="Reply vibe" description="How Thor talks and texts.">
        <div className="grid grid-cols-3 gap-2">
          {TONES.map((t) => {
            const active = settings.tone === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setTone(t.value)}
                aria-pressed={active}
                className={cn(
                  "rounded-xl border px-2 py-2.5 text-left transition-colors",
                  active ? "border-brand bg-brand/10" : "bg-card hover:bg-accent",
                )}
              >
                <span className="block text-sm font-medium">{t.label}</span>
                <span className="block text-[11px] text-muted-foreground">{t.hint}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Voice">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Volume2 className="size-4 text-muted-foreground" />
            <div>
              <p className="text-sm">Speak replies</p>
              <p className="text-xs text-muted-foreground">Thor reads answers out loud.</p>
            </div>
          </div>
          <Switch
            checked={settings.speak}
            onCheckedChange={(v) => updateSettings({ speak: v })}
            aria-label="Speak replies out loud"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Fingerprint className="size-4 text-muted-foreground" />
            <div>
              <p className="text-sm">Voice unlock</p>
              <p className="text-xs text-muted-foreground">
                {settings.voiceprint ? "Voice sample saved." : "Enroll your voice to enable."}
              </p>
            </div>
          </div>
          <Switch
            checked={settings.voiceUnlock}
            onCheckedChange={toggleVoiceLock}
            aria-label="Unlock with your voice"
          />
        </div>

        {voiceprint.capturing && (
          <div className="space-y-1.5">
            <p className="text-xs text-muted-foreground">Say a few words…</p>
            <Progress value={voiceprint.progress * 100} />
          </div>
        )}
        {voiceprint.error && <p className="text-xs text-destructive">{voiceprint.error}</p>}
        {voiceMsg && <p className="text-xs text-emerald-500">{voiceMsg}</p>}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={enroll}
            disabled={voiceprint.capturing}
          >
            <Mic className="size-3.5" />
            {settings.voiceprint ? "Re-enroll voice" : "Enroll voice"}
          </Button>
        </div>

        <p className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          Voice unlock is a convenience check, not real security — anyone who sounds close can get
          through. Set a PIN as backup.
        </p>

        <div className="space-y-2 pt-1">
          <div className="flex items-center gap-2">
            <KeyRound className="size-4 text-muted-foreground" />
            <span className="text-sm">Backup PIN</span>
            {settings.pin && <Badge variant="secondary">Set</Badge>}
          </div>
          <div className="flex gap-2">
            <Input
              value={pinDraft}
              onChange={(e) => {
                setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 8));
                setPinMsg(null);
              }}
              inputMode="numeric"
              placeholder="4–8 digits"
              aria-label="Backup PIN"
              type="password"
              className="h-10"
            />
            <Button variant="secondary" onClick={savePin} className="h-10">
              Save
            </Button>
            {settings.pin && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Remove PIN"
                className="h-10 w-10"
                onClick={() => {
                  updateSettings({ pin: null });
                  setPinMsg("PIN removed.");
                }}
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
          {pinMsg && <p className="text-xs text-muted-foreground">{pinMsg}</p>}
        </div>
      </Section>

      <Section title="Memory" description="Facts Thor keeps about you on this device.">
        <div className="flex gap-2">
          <Input
            value={factDraft}
            onChange={(e) => setFactDraft(e.target.value)}
            placeholder="e.g. I love mangoes"
            aria-label="New memory"
            className="h-10"
            onKeyDown={(e) => {
              if (e.key === "Enter" && factDraft.trim()) {
                addMemory(factDraft);
                setFactDraft("");
              }
            }}
          />
          <Button
            variant="secondary"
            className="h-10"
            onClick={() => {
              if (factDraft.trim()) {
                addMemory(factDraft);
                setFactDraft("");
              }
            }}
          >
            <Plus className="size-4" />
            Add
          </Button>
        </div>

        {memory.length === 0 ? (
          <p className="rounded-xl border border-dashed px-3 py-5 text-center text-xs text-muted-foreground">
            No memories yet. Tell Thor “remember my wifi password is …”.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {memory.map((f) => (
              <li
                key={f.id}
                className="flex items-start gap-2 rounded-lg border bg-card px-3 py-2 text-sm"
              >
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-brand" />
                <span className="min-w-0 flex-1 break-words">{f.text}</span>
                <button
                  type="button"
                  onClick={() => removeMemory(f.id)}
                  aria-label={`Forget "${f.text}"`}
                  className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Your phone" description="What Thor can read on this device.">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="size-4 text-muted-foreground" />
            <div>
              <p className="text-sm">{isNativeApp() ? "Android app" : "Browser app"}</p>
              <p className="text-xs text-muted-foreground">
                {nativeStatus ? nativeStatus.model : isNativeApp() ? "Bridge unavailable" : "Install the Android build for phone access"}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onOpenPermissions}>
            Permissions
          </Button>
        </div>

        {nativeStatus ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BellRing className="size-4 text-muted-foreground" />
                <div>
                  <p className="text-sm">Notification access</p>
                  <p className="text-xs text-muted-foreground">
                    {nativeStatus.notificationAccess
                      ? `${nativeNotifications.length} notifications visible`
                      : "Turn on Thor in Android settings"}
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={connectPhone}>
                {nativeStatus.notificationAccess ? "Manage" : "Enable"}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={refreshNative} disabled={nativeBusy}>
              {nativeBusy ? "Refreshing…" : "Refresh phone data"}
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
              In the browser, Thor can&apos;t read other apps&apos; notifications, calls or messages. The
              Android build adds a notification listener and opens the dialer and messages for you.
            </p>
            <Button variant="secondary" size="sm" className="w-full" asChild>
              <a href="/downloads/thor.apk" download>
                <Download className="size-3.5" />
                Download the Android app
              </a>
            </Button>
          </div>
        )}
      </Section>

      <Section title="Data" description="Everything stays on this device.">
        <div className="flex flex-wrap gap-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm">
                Clear chat history
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear chat history?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes every message in this conversation. Memories and reminders stay.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={clearChat}>Clear chat</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive">
                Reset everything
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset Thor?</AlertDialogTitle>
                <AlertDialogDescription>
                  This deletes your chat, memories, reminders, voice sample and settings from this
                  device. It can&apos;t be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my data</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    window.localStorage.clear();
                    window.location.reload();
                  }}
                >
                  Delete everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </Section>

      <p className="py-4 text-center text-[11px] leading-relaxed text-muted-foreground">
        Thor v1 · browser-based assistant. It can&apos;t access other apps&apos; notifications, messages
        or calls — that needs a native build.
      </p>
    </section>
  );
}
