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
import { ApiError } from "@/lib/api/client";
import { changePushSettings } from "@/lib/api/push";
import storage from "@/lib/startup/settings-storage";

const installationKey = "upd.push.installation";
const bindingKey = "upd.push.owner";
const setupKey = "upd.push.setup.v1";
const setupSchema = z.object({
  choice: z.enum(["skipped", "alerts", "offers"]),
  offerOwner: z.uuid().optional(),
  offerApplied: z.boolean().optional(),
});
type PushSetup = z.infer<typeof setupSchema>;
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

async function readSetup() {
  try {
    const raw = await storage.getItem(setupKey);
    return raw ? setupSchema.safeParse(JSON.parse(raw)).data : undefined;
  } catch {
    return undefined;
  }
}

function saveSetup(setup: PushSetup) {
  return storage.setItem(setupKey, JSON.stringify(setup));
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

async function createChannels(
  notifications: Awaited<ReturnType<typeof pushModule>>,
) {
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
}

async function requestPermission(
  notifications: Awaited<ReturnType<typeof pushModule>>,
  prompt: boolean,
) {
  let permission = await notifications.getPermissionsAsync();
  const provisional = notifications.IosAuthorizationStatus.PROVISIONAL;
  if (prompt && !allowed(permission, provisional) && permission.canAskAgain)
    permission = await notifications.requestPermissionsAsync();
  return allowed(permission, provisional);
}

export async function canOfferNotificationPermission() {
  if (!pushAvailable || (await readSetup())) return false;
  if (await SecureStore.getItemAsync(bindingKey)) return false;
  const notifications = await pushModule();
  const permission = await notifications.getPermissionsAsync();
  if (!permission.canAskAgain) return false;
  if (platform === "android")
    return !permission.granted || Number(Platform.Version) < 33;
  return (
    permission.ios?.status ===
      notifications.IosAuthorizationStatus.NOT_DETERMINED ||
    permission.status === "undetermined"
  );
}

export async function skippedNotificationSetup() {
  return (await readSetup())?.choice === "skipped";
}

export function finishNotificationSetup(offers?: boolean) {
  return inOrder(async () => {
    if (offers === undefined) {
      await saveSetup({ choice: "skipped" });
      return;
    }
    const notifications = await pushModule();
    await createChannels(notifications);
    const enabled = await requestPermission(notifications, true);
    await saveSetup({
      choice: enabled ? (offers ? "offers" : "alerts") : "skipped",
    });
  });
}

async function register(
  owner: string,
  prompt: boolean,
  rotatedToken?: DevicePushToken,
  initialInspiration?: true,
) {
  if (!pushAvailable || !platform || !projectId)
    throw new Error("Push delivery is unavailable in this build.");
  const notifications = await pushModule();
  await createChannels(notifications);
  const installation = await SecureStore.getItemAsync(installationKey);
  if (!(await requestPermission(notifications, prompt))) {
    if (installation)
      await changePushSettings(owner, {
        action: "unregister",
        installation_id: installation,
      }).catch(() => {});
    if (prompt)
      throw new Error(
        "Allow Unlock Paradise notifications in your phone settings.",
      );
    return false;
  }

  const id = installation || randomUUID();
  if (!installation) await SecureStore.setItemAsync(installationKey, id);
  const token = await notifications.getExpoPushTokenAsync({
    projectId,
    ...(rotatedToken ? { devicePushToken: rotatedToken } : {}),
  });
  const registration = {
    action: "register" as const,
    installation_id: id,
    token: token.data,
    platform,
    custom_sound: true as const,
  };
  let savedDefault = false;
  try {
    const settings = await changePushSettings(owner, {
      ...registration,
      ...(initialInspiration ? { initial_inspiration: true } : {}),
    });
    savedDefault = settings.initial_inspiration_saved === true;
  } catch (error) {
    // A phone can update before the website deploys the new registration field.
    if (
      !initialInspiration ||
      !(error instanceof ApiError) ||
      error.status !== 400
    )
      throw error;
    await changePushSettings(owner, registration);
  }
  await SecureStore.setItemAsync(bindingKey, owner);
  return savedDefault;
}

export function enableDevicePush(owner: string) {
  return inOrder(() => register(owner, true));
}

export function refreshDevicePush(owner: string, token?: DevicePushToken) {
  if (!pushAvailable) return Promise.resolve();
  return inOrder(async () => {
    const binding = await SecureStore.getItemAsync(bindingKey);
    const setup = await readSetup();
    if (binding !== owner && (!setup || setup.choice === "skipped")) return;
    const initialInspiration =
      setup?.choice === "offers" &&
      !setup.offerApplied &&
      (!setup.offerOwner || setup.offerOwner === owner);
    if (!initialInspiration) {
      await register(owner, false, token);
      return;
    }
    const pending = { ...setup, offerOwner: owner };
    if (!setup.offerOwner) await saveSetup(pending);
    if (await register(owner, false, token, true))
      await saveSetup({ ...pending, offerApplied: true });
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
