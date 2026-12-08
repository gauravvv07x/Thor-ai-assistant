"use client";

import {
  Bell,
  Camera,
  Check,
  ChevronRight,
  Image as ImageIcon,
  Mic,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePermissions } from "@/hooks/use-permissions";
import type { PermissionState } from "@/lib/native/thor-native";
import { cn } from "@/lib/utils";

const ICONS: Record<string, typeof Mic> = {
  RECORD_AUDIO: Mic,
  CAMERA: Camera,
  READ_MEDIA_IMAGES: ImageIcon,
  POST_NOTIFICATIONS: Bell,
};

function StatusPill({ state }: { state: PermissionState }) {
  const copy =
    state === "granted" ? "Allowed" : state === "denied" ? "Blocked" : state === "prompt" ? "Ask" : "Not needed";
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium",
        state === "granted"
          ? "bg-emerald-500/15 text-emerald-500"
          : state === "denied"
            ? "bg-destructive/15 text-destructive"
            : "bg-muted text-muted-foreground",
      )}
    >
      {copy}
    </span>
  );
}

export function PermissionsScreen({
  onDone,
  mode = "onboarding",
}: {
  onDone: () => void;
  mode?: "onboarding" | "settings";
}) {
  const { rows, requesting, error, request, openSettings, allGranted, native } = usePermissions();

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="grid size-14 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-white shadow-lg shadow-brand/30">
          <ShieldCheck className="size-7" />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">
            {mode === "onboarding" ? "A few permissions first" : "Permissions"}
          </h1>
          <p className="mx-auto max-w-[19rem] text-sm text-muted-foreground">
            Thor needs these to hear you, see what you send, and remind you. Nothing leaves your phone
            unless you ask.
          </p>
        </div>
      </div>

      <ul className="mt-7 space-y-2">
        {rows.map((row) => {
          const Icon = ICONS[row.key] ?? Sparkles;
          const granted = row.state === "granted";
          return (
            <li
              key={row.key}
              className="flex items-center gap-3 rounded-xl border bg-card px-3 py-3"
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full",
                  granted ? "bg-emerald-500/15 text-emerald-500" : "bg-muted text-muted-foreground",
                )}
              >
                {granted ? <Check className="size-4" /> : <Icon className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{row.label}</p>
                <p className="text-xs text-muted-foreground">{row.description}</p>
              </div>
              <StatusPill state={row.state} />
            </li>
          );
        })}
      </ul>

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

      {!native && (
        <p className="mt-4 rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          In the browser, Thor asks for the mic when you first use voice and for notifications when a
          reminder is set. Camera and photos are only requested inside the Android app.
        </p>
      )}

      <div className="mt-auto space-y-2 pt-6">
        <Button onClick={request} disabled={requesting} className="h-11 w-full">
          {requesting ? "Requesting…" : allGranted ? "Re-check permissions" : "Allow permissions"}
        </Button>
        {native && (
          <Button variant="ghost" size="sm" onClick={openSettings} className="w-full">
            Open Android settings
            <ChevronRight className="size-3.5" />
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={onDone} className="w-full text-muted-foreground">
          {mode === "onboarding" ? "Not now" : "Done"}
        </Button>
      </div>
    </div>
  );
}
