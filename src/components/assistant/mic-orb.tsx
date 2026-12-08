"use client";

import { Mic, Square, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type OrbState = "idle" | "listening" | "thinking" | "speaking";

const SIZES = {
  sm: { box: "size-9", icon: "size-4" },
  md: { box: "size-14", icon: "size-5" },
  lg: { box: "size-28", icon: "size-9" },
} as const;

export function MicOrb({
  state = "idle",
  size = "lg",
  onClick,
  className,
}: {
  state?: OrbState;
  size?: keyof typeof SIZES;
  onClick?: () => void;
  className?: string;
}) {
  const s = SIZES[size];
  const active = state === "listening";
  const Icon = state === "listening" ? Square : state === "thinking" ? Sparkles : Mic;

  return (
    <span className={cn("relative inline-flex items-center justify-center", className)}>
      {active && (
        <>
          <span className="absolute inset-0 animate-ping rounded-full bg-brand/30" />
          <span className="absolute -inset-3 animate-pulse rounded-full border border-brand/30" />
        </>
      )}
      {state === "thinking" && (
        <span className="absolute -inset-2 animate-pulse rounded-full border border-brand/25" />
      )}
      <button
        type="button"
        onClick={onClick}
        aria-label={active ? "Stop listening" : "Start voice input"}
        aria-pressed={active}
        className={cn(
          s.box,
          "relative grid place-items-center rounded-full text-white shadow-lg shadow-brand/30",
          "bg-gradient-to-br from-brand via-brand to-brand-2",
          "transition-transform duration-200 active:scale-95",
          "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/40",
          state === "thinking" && "animate-pulse",
          state === "speaking" && "opacity-80",
        )}
      >
        <Icon className={s.icon} strokeWidth={2.2} />
      </button>
    </span>
  );
}
