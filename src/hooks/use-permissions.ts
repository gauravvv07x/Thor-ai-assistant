"use client";

import { useCallback, useEffect, useState } from "react";
import {
  isNativeApp,
  nativeThor,
  type PermissionSnapshot,
  type PermissionState,
} from "@/lib/native/thor-native";

export type PermissionRow = {
  key: string;
  label: string;
  description: string;
  state: PermissionState;
};

const ROWS: { key: string; label: string; description: string; browserKey?: PermissionName }[] = [
  {
    key: "RECORD_AUDIO",
    label: "Microphone",
    description: "Talk to Thor and enroll your voice.",
    browserKey: "microphone",
  },
  {
    key: "CAMERA",
    label: "Camera",
    description: "Snap photos to send to Thor.",
    browserKey: "camera",
  },
  {
    key: "READ_MEDIA_IMAGES",
    label: "Photos & media",
    description: "Attach images from your gallery.",
  },
  {
    key: "POST_NOTIFICATIONS",
    label: "Notifications",
    description: "Get reminded when something is due.",
  },
];

function mapState(value: string | undefined): PermissionState {
  if (value === "granted" || value === "denied" || value === "prompt") return value;
  return "unavailable";
}

export function usePermissions() {
  const [native, setNative] = useState(false);
  const [snapshot, setSnapshot] = useState<PermissionSnapshot | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const isNative = isNativeApp();
    setNative(isNative);

    if (isNative) {
      nativeThor
        .getPermissionStatus()
        .then((snap) => setSnapshot(snap))
        .catch(() => setError("Couldn't read permission status."))
        .finally(() => setLoading(false));
      return;
    }

    let cancelled = false;
    (async () => {
      const next: Record<string, PermissionState> = {};
      try {
        if (navigator.permissions?.query) {
          for (const row of ROWS) {
            if (!row.browserKey) continue;
            try {
              const status = await navigator.permissions.query({ name: row.browserKey });
              next[row.key] = status.state as PermissionState;
            } catch {
              next[row.key] = "unavailable";
            }
          }
        }
      } catch {
        /* ignore */
      }
      if (!cancelled) {
        setSnapshot(next as PermissionSnapshot);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rows: PermissionRow[] = ROWS.map((row) => {
    let state = mapState(snapshot?.[row.key as keyof PermissionSnapshot] as string | undefined);
    if (!native && row.key === "POST_NOTIFICATIONS") {
      state =
        typeof Notification !== "undefined"
          ? (Notification.permission as PermissionState)
          : "unavailable";
    }
    if (!native && !row.browserKey && row.key !== "POST_NOTIFICATIONS") {
      state = "unavailable";
    }
    return { ...row, state };
  });

  const request = useCallback(async () => {
    setError(null);
    setRequesting(true);
    try {
      if (native) {
        const snap = await nativeThor.requestPermissions();
        setSnapshot(snap);
      } else {
        if (typeof Notification !== "undefined" && Notification.permission === "default") {
          await Notification.requestPermission().catch(() => undefined);
        }
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
          stream?.getTracks().forEach((t) => t.stop());
        }
        const snap: Record<string, PermissionState> = {};
        if (navigator.permissions?.query) {
          for (const row of ROWS) {
            if (!row.browserKey) continue;
            try {
              const status = await navigator.permissions.query({ name: row.browserKey });
              snap[row.key] = status.state as PermissionState;
            } catch {
              snap[row.key] = "unavailable";
            }
          }
        }
        snap.POST_NOTIFICATIONS =
          typeof Notification !== "undefined"
            ? (Notification.permission as PermissionState)
            : "unavailable";
        setSnapshot(snap as PermissionSnapshot);
      }
    } catch {
      setError("Couldn't request permissions. Open settings and allow them manually.");
    } finally {
      setRequesting(false);
    }
  }, [native]);

  const openSettings = useCallback(async () => {
    if (native) {
      await nativeThor.openAppSettings().catch(() => undefined);
    }
  }, [native]);

  const allGranted = rows.every((r) => r.state === "granted" || r.state === "unavailable");

  return {
    native,
    rows,
    allGranted,
    requesting,
    loading,
    error,
    request,
    openSettings,
    refresh: request,
  };
}
