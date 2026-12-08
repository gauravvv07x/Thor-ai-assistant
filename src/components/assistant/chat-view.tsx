"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, Sparkles, Square, X } from "lucide-react";
import { MicOrb } from "@/components/assistant/mic-orb";
import { Button } from "@/components/ui/button";
import { useSpeech } from "@/hooks/use-speech";
import type { Assistant } from "@/hooks/use-assistant";
import type { Message } from "@/lib/assistant/types";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  "remind me to drink water in 20 minutes",
  "what can you do?",
  "remember my name is Sam",
  "draft a reply saying I'll be there in 10",
];

function Rich({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <span key={i} className="block">
            {parts.map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j} className="font-semibold">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                <span key={j}>{part}</span>
              ),
            )}
            {line === "" && "\u00A0"}
          </span>
        );
      })}
    </>
  );
}

function Bubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div className={cn("flex w-full", isUser ? "justify-end" : "justify-start")}>
      <div className={cn("flex max-w-[85%] items-end gap-2", isUser && "flex-row-reverse")}>
        {!isUser && (
          <span className="mb-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-white">
            <Sparkles className="size-3.5" />
          </span>
        )}
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed break-words",
            isUser
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "rounded-bl-md bg-secondary text-secondary-foreground",
          )}
        >
          {message.pending && !message.content ? (
            <span className="flex items-center gap-1 py-1" aria-label="Thor is thinking">
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
              <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
            </span>
          ) : (
            <Rich text={message.content} />
          )}
        </div>
      </div>
    </div>
  );
}

export function ChatView({ assistant }: { assistant: Assistant }) {
  const { messages, send, thinking, speaking, mode, error, clearError } = assistant;
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const speech = useSpeech((text) => {
    void send(text);
  });

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
  }, [messages]);

  const submit = (event?: React.FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    void send(text);
    inputRef.current?.focus();
  };

  const micError = speech.error;

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center gap-6 py-10 text-center">
            <MicOrb state={thinking ? "thinking" : speaking ? "speaking" : "idle"} size="lg" onClick={speech.toggle} />
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold tracking-tight">hey, i&apos;m Thor</h2>
              <p className="mx-auto max-w-[16rem] text-sm text-muted-foreground">
                Tap the orb and talk, or type below. I remember what you tell me.
              </p>
            </div>
            <div className="grid w-full max-w-sm gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void send(s)}
                  className="rounded-xl border bg-card/60 px-3.5 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((m) => (
              <Bubble key={m.id} message={m} />
            ))}
          </div>
        )}
      </div>

      {(error || micError) && (
        <div className="mx-4 mb-2 flex items-start justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <span>{micError ?? error}</span>
          <button
            type="button"
            onClick={() => {
              clearError();
              speech.clearError();
            }}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <form
        onSubmit={submit}
        className="sticky bottom-0 border-t bg-background/90 px-3 pt-2.5 backdrop-blur"
        style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
      >
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={speech.listening ? "Stop voice input" : "Start voice input"}
            onClick={speech.toggle}
            className={cn(
              "size-10 shrink-0 rounded-full",
              speech.listening ? "bg-brand/15 text-brand" : "text-muted-foreground",
            )}
          >
            {speech.listening ? <Square className="size-4" /> : <Mic className="size-4" />}
          </Button>
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask Thor anything…"
            aria-label="Message Thor"
            autoComplete="off"
            enterKeyHint="send"
            className="h-10 min-w-0 flex-1 rounded-full border bg-input/30 px-4 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
          />
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={!draft.trim() || thinking}
            className="size-10 shrink-0 rounded-full"
          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          {mode === "local" ? "Offline brain · add an AI key for full answers" : mode === "ai" ? "Connected to AI" : "Voice + text · remembers you"}
        </p>
      </form>

      {speech.listening && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background/95 px-8 backdrop-blur-xl">
          <MicOrb state="listening" size="lg" onClick={speech.stop} />
          <div className="w-full max-w-sm text-center">
            <p className="min-h-[3rem] text-lg leading-snug">
              {speech.interim || <span className="text-muted-foreground">Listening…</span>}
            </p>
            <p className="mt-3 text-xs text-muted-foreground">Tap the orb to stop</p>
          </div>
        </div>
      )}
    </section>
  );
}
