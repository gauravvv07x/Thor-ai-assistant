"use client";

import { useCallback, useState } from "react";

const SAMPLE_MS = 2600;
const BINS = 24;

export function cosineSimilarity(a: number[], b: number[]) {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export function useVoiceprint() {
  const [capturing, setCapturing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const capture = useCallback(async (): Promise<number[] | null> => {
    setError(null);
    setProgress(0);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Microphone isn't available in this browser.");
      return null;
    }

    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) {
        setError("Audio processing isn't supported here.");
        return null;
      }
      ctx = new AudioCtor();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.6;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const sums = new Array(BINS).fill(0);
      let frames = 0;
      const startedAt = performance.now();
      setCapturing(true);

      await new Promise<void>((resolve) => {
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const step = Math.floor(data.length / BINS);
          for (let b = 0; b < BINS; b++) {
            let sum = 0;
            for (let i = b * step; i < (b + 1) * step; i++) sum += data[i];
            sums[b] += sum / step;
          }
          frames++;
          const elapsed = performance.now() - startedAt;
          setProgress(Math.min(1, elapsed / SAMPLE_MS));
          if (elapsed >= SAMPLE_MS) resolve();
          else setTimeout(tick, 45);
        };
        tick();
      });

      const vector = sums.map((v) => v / Math.max(1, frames));
      const max = Math.max(...vector, 1);
      return vector.map((v) => Math.round((v / max) * 1000) / 1000);
    } catch {
      setError("Couldn't use the mic. Check microphone permission and try again.");
      return null;
    } finally {
      setCapturing(false);
      setProgress(0);
      stream?.getTracks().forEach((t) => t.stop());
      if (ctx) await ctx.close().catch(() => undefined);
    }
  }, []);

  return { capture, capturing, progress, error, clearError: () => setError(null) };
}
