"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";

export type NativeNotification = {
  id: string;
  packageName: string;
  app: string;
  title: string;
  text: string;
  at: number;
  ongoing: boolean;
};

export type NativeStatus = {
  platform: string;
  sdkInt: number;
  model: string;
  notificationAccess: boolean;
  listenerRunning: boolean;
};

export type NativeStats = {
  batteryLevel: number;
  charging: boolean;
  online: boolean;
  networkType: string;
  storageTotal?: number;
  storageUsed?: number;
  model: string;
  androidVersion: string;
};

type ThorNativePlugin = {
  getStatus(): Promise<NativeStatus>;
  openNotificationSettings(): Promise<void>;
  getNotifications(options: { limit?: number }): Promise<{
    notifications: NativeNotification[];
    granted: boolean;
  }>;
  clearNotifications(): Promise<void>;
  dial(options: { number: string }): Promise<void>;
  sendSms(options: { number: string; body?: string }): Promise<void>;
  getDeviceStats(): Promise<NativeStats>;
};

const Native = registerPlugin<ThorNativePlugin>("ThorNative");

export function isNativeApp() {
  return typeof window !== "undefined" && Capacitor.isNativePlatform();
}

export const nativeThor = {
  getStatus: () => Native.getStatus(),
  openNotificationSettings: () => Native.openNotificationSettings(),
  getNotifications: (limit = 30) => Native.getNotifications({ limit }),
  clearNotifications: () => Native.clearNotifications(),
  dial: (number: string) => Native.dial({ number }),
  sendSms: (number: string, body?: string) => Native.sendSms({ number, body }),
  getDeviceStats: () => Native.getDeviceStats(),
};
