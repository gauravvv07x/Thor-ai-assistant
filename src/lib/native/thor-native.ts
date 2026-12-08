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

export type PermissionState = "granted" | "denied" | "prompt" | "unavailable";

export type PermissionSnapshot = {
  RECORD_AUDIO?: PermissionState;
  CAMERA?: PermissionState;
  POST_NOTIFICATIONS?: PermissionState;
  READ_MEDIA_IMAGES?: PermissionState;
  READ_MEDIA_VIDEO?: PermissionState;
  READ_MEDIA_AUDIO?: PermissionState;
  READ_EXTERNAL_STORAGE?: PermissionState;
  notificationAccess?: boolean;
};

type ThorNativePlugin = {
  getStatus(): Promise<NativeStatus>;
  getPermissionStatus(): Promise<PermissionSnapshot>;
  requestPermissions(): Promise<PermissionSnapshot>;
  openAppSettings(): Promise<void>;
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
  getPermissionStatus: () => Native.getPermissionStatus(),
  requestPermissions: () => Native.requestPermissions(),
  openAppSettings: () => Native.openAppSettings(),
  openNotificationSettings: () => Native.openNotificationSettings(),
  getNotifications: (limit = 30) => Native.getNotifications({ limit }),
  clearNotifications: () => Native.clearNotifications(),
  dial: (number: string) => Native.dial({ number }),
  sendSms: (number: string, body?: string) => Native.sendSms({ number, body }),
  getDeviceStats: () => Native.getDeviceStats(),
};
