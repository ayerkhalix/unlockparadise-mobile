import Constants from "expo-constants";
import { isRunningInExpoGo } from "expo";
import { randomUUID } from "expo-crypto";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type {
  DevicePushToken,
  NotificationPermissionsStatus,
} from "expo-notifications";
import { z } from "zod";
import { changePushSettings } from "@/lib/api/push";

const installationKey = "upd.push.installation";
const bindingKey = "upd.push.owner";
const projectId = z
  .uuid()
  .safeParse(
    Constants.easConfig?.projectId ??
      Constants.expoConfig?.extra?.eas?.projectId,
  ).data;
const platform =
  Platform.OS === "android" || Platform.OS === "ios" ? Platform.OS : null;

export const pushAvailable = Boolean(
  platform && !isRunningInExpoGo() && projectId,
);
export const pushModule = () => import("expo-notifications");

let queue = Promise.resolve();
function inOrder<T>(operation: () => Promise<T>) {
  const next = queue.then(operation);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function allowed(
  permission: NotificationPermissionsStatus,
  provisional: number,
) {
  return permission.granted || permission.ios?.status === provisional;
}

export async function devicePushPermission(owner: string) {
  if (!pushAvailable) return "unavailable";
  const notifications = await pushModule();
  const permission = await notifications.getPermissionsAsync();
  if (!allowed(permission, notifications.IosAuthorizationStatus.PROVISIONAL))
    return permission.canAskAgain ? "ask" : "blocked";
  return (await SecureStore.getItemAsync(bindingKey)) === owner
    ? "allowed"
    : "ask";
}

async function register(
  owner: string,
  prompt: boolean,
  rotatedToken?: DevicePushToken,
) {
  if (!pushAvailable || !platform || !projectId)
    throw new Error("Push delivery is unavailable in this build.");
  const notifications = await pushModule();
  if (platform === "android") {
    await notifications.setNotificationChannelAsync("trip-reminders-v2", {
      name: "Trip reminders",
      sound: "paradise_notification.wav",
      importance: notifications.AndroidImportance.HIGH,
    });
    await notifications.setNotificationChannelAsync("travel-inspiration-v2", {
      name: "Travel inspiration",
      sound: "paradise_notification.wav",
      importance: notifications.AndroidImportance.DEFAULT,
    });
  }

  const installation = await SecureStore.getItemAsync(installationKey);
  let permission = await notifications.getPermissionsAsync();
  const provisional = notifications.IosAuthorizationStatus.PROVISIONAL;
  if (prompt && !allowed(permission, provisional) && permission.canAskAgain)
    permission = await notifications.requestPermissionsAsync();

  if (!allowed(permission, provisional)) {
    if (installation)
      await changePushSettings(owner, {
        action: "unregister",
        installation_id: installation,
      }).catch(() => {});
    if (prompt)
      throw new Error(
        "Allow Unlock Paradise notifications in your phone settings.",
      );
    return;
  }

  const id = installation || randomUUID();
  if (!installation) await SecureStore.setItemAsync(installationKey, id);
  const token = await notifications.getExpoPushTokenAsync({
    projectId,
    ...(rotatedToken ? { devicePushToken: rotatedToken } : {}),
  });
  await changePushSettings(owner, {
    action: "register",
    installation_id: id,
    token: token.data,
    platform,
    custom_sound: true,
  });
  await SecureStore.setItemAsync(bindingKey, owner);
}

export function enableDevicePush(owner: string) {
  return inOrder(() => register(owner, true));
}

export function refreshDevicePush(owner: string, token?: DevicePushToken) {
  if (!pushAvailable) return Promise.resolve();
  return inOrder(async () => {
    if ((await SecureStore.getItemAsync(bindingKey)) !== owner) return;
    await register(owner, false, token);
  });
}

export function disconnectDevicePush(owner: string) {
  if (!pushAvailable) return Promise.resolve();
  return inOrder(async () => {
    const installation = await SecureStore.getItemAsync(installationKey);
    if (!installation || (await SecureStore.getItemAsync(bindingKey)) !== owner)
      return;
    await changePushSettings(owner, {
      action: "unregister",
      installation_id: installation,
    });
    await SecureStore.deleteItemAsync(bindingKey);
  });
}
