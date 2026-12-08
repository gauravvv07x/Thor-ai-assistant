"use client";

import { useCallback, useEffect, useState } from "react";

type BatteryManager = EventTarget & {
  level: number;
  charging: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
};

type Connection = {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
};

export type DeviceInfo = {
  online: boolean;
  battery: { level: number; charging: boolean } | null;
  connection: Connection | null;
  storage: { usage: number; quota: number } | null;
  memoryGb: number | null;
  platform: string;
  timezone: string;
  screen: string;
  language: string;
  updatedAt: number;
};

const EMPTY: DeviceInfo = {
  online: true,
  battery: null,
  connection: null,
  storage: null,
  memoryGb: null,
  platform: "Unknown",
  timezone: "Unknown",
  screen: "—",
  language: "—",
  updatedAt: 0,
};

export function useDeviceInfo() {
  const [info, setInfo] = useState<DeviceInfo>(EMPTY);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManager>;
      connection?: Connection;
      deviceMemory?: number;
    };

    let battery: DeviceInfo["battery"] = null;
    try {
      if (nav.getBattery) {
        const b = await nav.getBattery();
        battery = { level: Math.round(b.level * 100), charging: b.charging };
      }
    } catch {
      battery = null;
    }

    let storage: DeviceInfo["storage"] = null;
    try {
      if (navigator.storage?.estimate) {
        const est = await navigator.storage.estimate();
        if (est.usage != null && est.quota != null) storage = { usage: est.usage, quota: est.quota };
      }
    } catch {
      storage = null;
    }

    setInfo({
      online: navigator.onLine,
      battery,
      connection: nav.connection ?? null,
      storage,
      memoryGb: nav.deviceMemory ?? null,
      platform: /Android/i.test(navigator.userAgent)
        ? "Android"
        : /iPhone|iPad/i.test(navigator.userAgent)
          ? "iOS"
          : navigator.platform || "Desktop",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "Unknown",
      screen: `${window.screen.width} × ${window.screen.height}`,
      language: navigator.language,
      updatedAt: Date.now(),
    });
    setRefreshing(false);
  }, []);

  useEffect(() => {
    refresh();
    const onOnline = () => setInfo((p) => ({ ...p, online: true }));
    const onOffline = () => setInfo((p) => ({ ...p, online: false }));
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [refresh]);

  return { info, refresh, refreshing };
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[unit]}`;
}
