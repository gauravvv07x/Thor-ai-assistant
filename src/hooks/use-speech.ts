"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isNativeApp } from "@/lib/native/thor-native";

type SpeechModule = typeof import("@capacitor-community/speech-recognition");
type TtsModule = typeof import("@capacitor-community/text-to-speech");

let speechModule: SpeechModule | null = null;
let ttsModule: TtsModule | null = null;

async function loadSpeech(): Promise<SpeechModule> {
  if (!speechModule) speechModule = await import("@capacitor-community/speech-recognition");
  return speechModule;
}

async function loadTts(): Promise<TtsModule> {
  if (!ttsModule) ttsModule = await import("@capacitor-community/text-to-speech");
  return ttsModule;
}

type RecognitionEvent = {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0: { transcript: string; confidence: number };
    };
  };
};

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERROR_COPY: Record<string, string> = {
  "not-allowed": "Microphone access is blocked. Allow mic in your browser settings and try again.",
  "service-not-allowed": "Speech recognition is blocked by the browser. Try Chrome, or type instead.",
  "no-speech": "I didn't catch that. Tap the mic and try again.",
  "audio-capture": "No microphone found. Check your device and try again.",
  network: "Speech recognition needs a connection. Check your network.",
  aborted: "",
};

export function useSpeech(onFinal: (text: string) => void) {
  const [native, setNative] = useState(false);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const finalRef = useRef(onFinal);
  const nativeTextRef = useRef("");
  finalRef.current = onFinal;

  useEffect(() => {
    const isNative = isNativeApp();
    setNative(isNative);

    if (isNative) {
      let cancelled = false;
      let cleanups: Array<() => void> = [];
      (async () => {
        try {
          const { SpeechRecognition } = await loadSpeech();
          const { available } = await SpeechRecognition.available();
          if (cancelled) return;
          setSupported(available);
          if (!available) return;

          const partial = await SpeechRecognition.addListener("partialResults", (data) => {
            const text = data.matches?.[0] ?? "";
            nativeTextRef.current = text;
            setInterim(text);
          });
          const state = await SpeechRecognition.addListener("listeningState", (data) => {
            if (data.status === "started") {
              setListening(true);
              return;
            }
            setListening(false);
            setInterim("");
            const text = nativeTextRef.current.trim();
            nativeTextRef.current = "";
            if (text) finalRef.current(text);
          });
          cleanups = [() => partial.remove(), () => state.remove()];
        } catch {
          if (!cancelled) setError("Voice input isn't available on this device.");
        }
      })();
      return () => {
        cancelled = true;
        cleanups.forEach((fn) => fn());
      };
    }

    setSupported(Boolean(getRecognitionCtor()));
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    if (native) {
      void loadSpeech()
        .then(({ SpeechRecognition }) => SpeechRecognition.stop())
        .catch(() => undefined);
      setListening(false);
      setInterim("");
      return;
    }
    recognitionRef.current?.stop();
    setListening(false);
    setInterim("");
  }, [native]);

  const start = useCallback(() => {
    setError(null);

    if (native) {
      (async () => {
        try {
          const { SpeechRecognition } = await loadSpeech();
          const perms = await SpeechRecognition.requestPermissions();
          if (perms.speechRecognition !== "granted") {
            setError("Thor needs microphone permission. Allow it in Android settings.");
            return;
          }
          nativeTextRef.current = "";
          setInterim("");
          await SpeechRecognition.start({
            language: navigator.language || "en-US",
            maxResults: 1,
            partialResults: true,
            popup: false,
          });
        } catch {
          setError("Couldn't start the mic. Try again.");
        }
      })();
      return;
    }

    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setError("Voice input isn't supported in this browser. Try Chrome on Android.");
      return;
    }
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }

    const rec = new Ctor();
    rec.lang = navigator.language || "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      setListening(true);
      setError(null);
      setInterim("");
    };

    rec.onresult = (event) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? "";
        if (result.isFinal) {
          const trimmed = transcript.trim();
          if (trimmed) finalRef.current(trimmed);
        } else {
          interimText += transcript;
        }
      }
      setInterim(interimText);
    };

    rec.onerror = (event) => {
      const message = ERROR_COPY[event.error] ?? "Voice input hit a snag. Try again.";
      if (message) setError(message);
      setListening(false);
      setInterim("");
    };

    rec.onend = () => {
      setListening(false);
      setInterim("");
      recognitionRef.current = null;
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setError("Couldn't start the mic. Give it a second and tap again.");
    }
  }, [native]);

  const toggle = useCallback(() => {
    if (listening) stop();
    else start();
  }, [listening, start, stop]);

  return {
    supported,
    listening,
    interim,
    error,
    start,
    stop,
    toggle,
    clearError: () => setError(null),
  };
}

function cleanForSpeech(text: string) {
  return text
    .replace(/```[\s\S]*?```/g, " code block ")
    .replace(/[*_#>`~]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function useSpeechSynthesis() {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const native = useRef(false);
  const endTimer = useRef<number | null>(null);

  useEffect(() => {
    native.current = isNativeApp();
    setSupported(native.current || (typeof window !== "undefined" && "speechSynthesis" in window));
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      if (native.current) {
        void loadTts()
          .then(({ TextToSpeech }) => TextToSpeech.stop())
          .catch(() => undefined);
      }
      if (endTimer.current) window.clearTimeout(endTimer.current);
    };
  }, []);

  const cancel = useCallback(() => {
    if (endTimer.current) window.clearTimeout(endTimer.current);
    setSpeaking(false);
    if (native.current) {
      void loadTts()
        .then(({ TextToSpeech }) => TextToSpeech.stop())
        .catch(() => undefined);
      return;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const speak = useCallback((text: string) => {
    const clean = cleanForSpeech(text);
    if (!clean) return;

    if (native.current) {
      setSpeaking(true);
      loadTts()
        .then(({ TextToSpeech }) =>
          TextToSpeech.speak({
            text: clean,
            lang: "en-US",
            rate: 1.0,
            pitch: 1.05,
            volume: 1.0,
          }),
        )
        .catch(() => undefined)
        .finally(() => {
          const ms = Math.min(20000, Math.max(1200, clean.length * 62));
          if (endTimer.current) window.clearTimeout(endTimer.current);
          endTimer.current = window.setTimeout(() => setSpeaking(false), ms);
        });
      return;
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = 1.03;
    utterance.pitch = 1.05;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }, []);

  return { supported, speaking, speak, cancel };
}
