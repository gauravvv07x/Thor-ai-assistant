"use client";

import { useState } from "react";
import { KeyRound, Lock, Mic } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MicOrb } from "@/components/assistant/mic-orb";
import { Progress } from "@/components/ui/progress";
import { useVoiceprint, cosineSimilarity } from "@/hooks/use-voiceprint";
import { verifyPin } from "@/lib/assistant/pin";
import type { Assistant } from "@/hooks/use-assistant";

const THRESHOLD = 0.75;

export function LockScreen({ assistant }: { assistant: Assistant }) {
  const { settings, unlock, updateSettings } = assistant;
  const voiceprint = useVoiceprint();
  const [message, setMessage] = useState<string | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);

  const tryVoice = async () => {
    setMessage(null);
    setScore(null);
    const vector = await voiceprint.capture();
    if (!vector) return;
    if (!settings.voiceprint) {
      setMessage("No voice sample saved. Use your PIN or turn off voice unlock.");
      return;
    }
    const similarity = cosineSimilarity(vector, settings.voiceprint);
    setScore(similarity);
    if (similarity >= THRESHOLD) unlock();
    else setMessage("That didn't sound like your saved voice. Try again.");
  };

  const tryPin = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);
    if (await verifyPin(pin, settings.pin)) unlock();
    else {
      setMessage("Wrong PIN. Try again.");
      setPin("");
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 py-10 text-center">
      <div className="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground">
        <Lock className="size-3" />
        Locked
      </div>

      <div className="space-y-2">
        <MicOrb
          state={voiceprint.capturing ? "listening" : "idle"}
          size="lg"
          onClick={voiceprint.capturing ? undefined : tryVoice}
        />
        <h1 className="pt-2 text-xl font-semibold tracking-tight">Nova is locked</h1>
        <p className="mx-auto max-w-[17rem] text-sm text-muted-foreground">
          Tap the orb and say a few words to unlock with your voice.
        </p>
      </div>

      {voiceprint.capturing && (
        <div className="w-full max-w-xs space-y-1.5">
          <p className="text-xs text-muted-foreground">Listening…</p>
          <Progress value={voiceprint.progress * 100} />
        </div>
      )}

      {(message || voiceprint.error) && (
        <p className="max-w-xs text-xs text-destructive">{voiceprint.error ?? message}</p>
      )}

      {score !== null && score < THRESHOLD && (
        <p className="text-[11px] text-muted-foreground">
          Match {Math.round(score * 100)}% — needs {Math.round(THRESHOLD * 100)}%
        </p>
      )}

      <div className="flex w-full max-w-xs flex-col gap-2">
        {settings.pin && (
          <>
            {showPin ? (
              <form onSubmit={tryPin} className="flex gap-2">
                <Input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  type="password"
                  inputMode="numeric"
                  placeholder="PIN"
                  aria-label="PIN"
                  autoFocus
                  className="h-10"
                />
                <Button type="submit" className="h-10">
                  Unlock
                </Button>
              </form>
            ) : (
              <Button variant="outline" onClick={() => setShowPin(true)}>
                <KeyRound className="size-4" />
                Use PIN instead
              </Button>
            )}
          </>
        )}
        <Button variant="ghost" size="sm" onClick={tryVoice} disabled={voiceprint.capturing}>
          <Mic className="size-3.5" />
          Retry voice
        </Button>
        <button
          type="button"
          onClick={() => {
            updateSettings({ voiceUnlock: false });
            unlock();
          }}
          className="text-[11px] text-muted-foreground underline underline-offset-4"
        >
          Turn off voice lock and continue
        </button>
      </div>
    </div>
  );
}
