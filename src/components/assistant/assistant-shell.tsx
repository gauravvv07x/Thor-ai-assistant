"use client";

import { useEffect, useState } from "react";
import { Activity, Lock, MessagesSquare, Settings2, Sparkles } from "lucide-react";
import { ChatView } from "@/components/assistant/chat-view";
import { ActivityView } from "@/components/assistant/activity-view";
import { SettingsView } from "@/components/assistant/settings-view";
import { LockScreen } from "@/components/assistant/lock-screen";
import { PermissionsScreen } from "@/components/assistant/permissions-screen";
import { useAssistant } from "@/hooks/use-assistant";
import { cn } from "@/lib/utils";

type Tab = "chat" | "activity" | "you";

const TABS: { id: Tab; label: string; icon: typeof MessagesSquare }[] = [
  { id: "chat", label: "Chat", icon: MessagesSquare },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "you", label: "You", icon: Settings2 },
];

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark min-h-dvh bg-background text-foreground">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col overflow-hidden bg-background md:my-6 md:min-h-[calc(100dvh-3rem)] md:rounded-[2rem] md:border md:shadow-2xl">
        {children}
      </div>
    </div>
  );
}

export function AssistantShell() {
  const assistant = useAssistant();
  const [tab, setTab] = useState<Tab>("chat");
  const [showPermissions, setShowPermissions] = useState(false);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested === "activity" || requested === "you") setTab(requested);
  }, []);

  if (!assistant.ready) {
    return (
      <Shell>
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="size-16 animate-pulse rounded-full bg-gradient-to-br from-brand to-brand-2" />
          <p className="text-sm text-muted-foreground">Waking Thor…</p>
        </div>
      </Shell>
    );
  }

  if (assistant.locked) {
    return (
      <Shell>
        <LockScreen assistant={assistant} />
      </Shell>
    );
  }

  if (showPermissions || !assistant.settings.onboarded) {
    return (
      <Shell>
        <PermissionsScreen
          mode={assistant.settings.onboarded ? "settings" : "onboarding"}
          onDone={() => {
            assistant.updateSettings({ onboarded: true });
            setShowPermissions(false);
          }}
        />
      </Shell>
    );
  }

  const status = assistant.thinking
    ? "Thinking…"
    : assistant.speaking
      ? "Speaking…"
      : assistant.mode === "local"
        ? "Offline brain"
        : assistant.mode === "ai"
          ? "Connected"
          : "Ready when you are";

  return (
    <Shell>
      <header
        className="flex items-center justify-between gap-3 border-b px-4 py-3"
        style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-white shadow-md shadow-brand/30">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">Thor</p>
            <p className="truncate text-[11px] text-muted-foreground">{status}</p>
          </div>
        </div>
        {assistant.settings.voiceUnlock && (
          <button
            type="button"
            onClick={assistant.lock}
            aria-label="Lock Thor"
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <Lock className="size-4" />
          </button>
        )}
      </header>

      <main className="flex min-h-0 flex-1 flex-col">
        {tab === "chat" && <ChatView assistant={assistant} />}
        {tab === "activity" && <ActivityView assistant={assistant} />}
        {tab === "you" && (
          <SettingsView assistant={assistant} onOpenPermissions={() => setShowPermissions(true)} />
        )}
      </main>

      <nav
        className="grid grid-cols-3 border-t bg-background/95 backdrop-blur"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] transition-colors",
                active ? "text-brand" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
              {label}
            </button>
          );
        })}
      </nav>
    </Shell>
  );
}
