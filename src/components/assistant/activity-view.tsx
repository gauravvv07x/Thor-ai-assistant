"use client";

import {
  BatteryCharging,
  BatteryMedium,
  Bell,
  CheckCircle2,
  Circle,
  HardDrive,
  Info,
  RefreshCw,
  Signal,
  Smartphone,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDeviceInfo, formatBytes } from "@/hooks/use-device";
import type { Assistant } from "@/hooks/use-assistant";
import { cn } from "@/lib/utils";

function relative(ts: number) {
  const diff = Date.now() - ts;
  if (diff < 45000) return "just now";
  const mins = Math.round(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" });
}

function when(ts: number) {
  const d = new Date(ts);
  const today = new Date();
  const sameDay = d.toDateString() === today.toDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return sameDay ? time : `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Smartphone;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5" />
        {label}
      </div>
      <p className="mt-1.5 text-lg font-semibold tabular-nums leading-none">{value}</p>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

const ACTIVITY_ICON = {
  info: Info,
  success: CheckCircle2,
  warn: TriangleAlert,
} as const;

export function ActivityView({ assistant }: { assistant: Assistant }) {
  const { reminders, activity, completeReminder, removeReminder } = assistant;
  const { info, refresh, refreshing } = useDeviceInfo();
  const pending = reminders.filter((r) => !r.done).sort((a, b) => a.dueAt - b.dueAt);
  const done = reminders.filter((r) => r.done);

  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-4">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">On your phone</h2>
          <p className="text-xs text-muted-foreground">Live where the browser allows</p>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing}>
          <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <StatCard
          icon={info.battery?.charging ? BatteryCharging : BatteryMedium}
          label="Battery"
          value={info.battery ? `${info.battery.level}%` : "—"}
          hint={info.battery ? (info.battery.charging ? "Charging" : "On battery") : "Not exposed here"}
        />
        <StatCard
          icon={Signal}
          label="Network"
          value={info.online ? "Online" : "Offline"}
          hint={info.connection?.effectiveType ? `${info.connection.effectiveType.toUpperCase()} connection` : "Connected"}
        />
        <StatCard
          icon={HardDrive}
          label="App storage"
          value={info.storage ? formatBytes(info.storage.usage) : "—"}
          hint={info.storage ? `of ${formatBytes(info.storage.quota)}` : "Unavailable"}
        />
        <StatCard
          icon={Smartphone}
          label="Device"
          value={info.platform}
          hint={info.memoryGb ? `${info.memoryGb} GB RAM · ${info.screen}` : info.screen}
        />
      </div>

      <p className="mt-2.5 rounded-lg bg-muted/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
        Nova runs in the browser, so it can&apos;t read notifications or messages from other apps. Install it
        to your home screen and everything you do here works offline.
      </p>

      <div className="mt-6 flex items-center justify-between">
        <h3 className="text-sm font-semibold">Reminders</h3>
        <Badge variant="secondary">{pending.length} pending</Badge>
      </div>

      <div className="mt-2 space-y-1.5">
        {pending.length === 0 && done.length === 0 && (
          <div className="rounded-xl border border-dashed px-3 py-6 text-center">
            <Bell className="mx-auto size-5 text-muted-foreground" />
            <p className="mt-2 text-sm font-medium">Nothing scheduled</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Say “remind me to call mom at 6pm”.
            </p>
          </div>
        )}
        {[...pending, ...done].map((r) => (
          <div
            key={r.id}
            className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5"
          >
            <button
              type="button"
              onClick={() => completeReminder(r.id)}
              aria-label={r.done ? `Mark "${r.text}" as pending` : `Mark "${r.text}" as done`}
              className={cn("shrink-0", r.done ? "text-brand" : "text-muted-foreground")}
            >
              {r.done ? <CheckCircle2 className="size-5" /> : <Circle className="size-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <p className={cn("truncate text-sm", r.done && "text-muted-foreground line-through")}>
                {r.text}
              </p>
              <p className="text-[11px] text-muted-foreground">{when(r.dueAt)}</p>
            </div>
            <button
              type="button"
              onClick={() => removeReminder(r.id)}
              aria-label={`Delete reminder "${r.text}"`}
              className="shrink-0 text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold">App activity</h3>
        <span className="text-[11px] text-muted-foreground">Updated {relative(info.updatedAt)}</span>
      </div>

      <div className="space-y-1.5 pb-4">
        {activity.length === 0 ? (
          <p className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            Actions you take — reminders, timers, opened apps — show up here.
          </p>
        ) : (
          activity.map((item) => {
            const Icon = ACTIVITY_ICON[item.kind];
            return (
              <div key={item.id} className="flex items-start gap-3 rounded-xl px-1 py-2">
                <span
                  className={cn(
                    "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full",
                    item.kind === "warn"
                      ? "bg-amber-500/15 text-amber-500"
                      : item.kind === "success"
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{item.title}</p>
                  {item.detail && <p className="truncate text-xs text-muted-foreground">{item.detail}</p>}
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">{relative(item.at)}</span>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
