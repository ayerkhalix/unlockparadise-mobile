import { z } from "zod";
import { api } from "@/lib/query/provider";
import { notificationTarget } from "@/features/notifications/push-intent";

export const leadMinutesSchema = z.union([
  z.literal(30),
  z.literal(60),
  z.literal(180),
]);
const pushSettings = z.object({
  trip_reminders: z.boolean(),
  inspiration: z.boolean(),
  delivery_ready: z.boolean(),
  initial_inspiration_saved: z.boolean().optional(),
  trip: z
    .object({
      enabled: z.boolean(),
      lead_minutes: leadMinutesSchema.nullable(),
      checklist: z.boolean(),
      active_stop_id: z.uuid().nullable(),
      finished_stop_id: z.uuid().nullable(),
      snoozed_until: z.string().nullable(),
    })
    .nullable(),
});
export type PushSettings = z.infer<typeof pushSettings>;
export type LeadMinutes = z.infer<typeof leadMinutesSchema>;
export type PushChange =
  | { action: "preferences"; trip_reminders?: boolean; inspiration?: boolean }
  | {
      action: "register";
      installation_id: string;
      token: string;
      platform: "android" | "ios";
      custom_sound: true;
      initial_inspiration?: true;
    }
  | { action: "unregister"; installation_id: string }
  | { action: "open"; delivery_id: string }
  | {
      action: "trip";
      trip_id: string;
      enabled?: boolean;
      lead_minutes?: LeadMinutes | null;
      checklist?: boolean;
      active_stop_id?: string | null;
      snooze?: boolean;
      finish_stop?: boolean;
    };

const resource = "/api/v1/notifications/";
export const pushSettingsKey = (owner?: string, trip?: string) =>
  ["account", owner, "push-preferences", ...(trip ? [trip] : [])] as const;

export function getPushSettings(
  owner: string,
  trip?: string,
  signal?: AbortSignal,
) {
  const path = trip ? `${resource}?trip=${encodeURIComponent(trip)}` : resource;
  return api.get(path, pushSettings, { auth: "required", owner, signal });
}

export function changePushSettings(
  owner: string,
  command: PushChange,
  signal?: AbortSignal,
) {
  return api.write("POST", resource, pushSettings, command, owner, signal);
}

const inboxPage = z.object({
  notifications: z.array(
    z.object({
      id: z.uuid(),
      title: z.string(),
      body: z.string(),
      kind: z.string(),
      created_at: z.iso.datetime({ offset: true }),
      opened_at: z.iso.datetime({ offset: true }).nullable(),
      target: notificationTarget.nullable().catch(null),
    }),
  ),
  unread: z.number().int().nonnegative(),
  next: z.uuid().nullable(),
});

export type InboxItem = z.infer<typeof inboxPage>["notifications"][number];
export const pushInboxKey = (owner?: string) =>
  ["account", owner, "push-inbox"] as const;

export function getPushInbox(
  owner: string,
  before: string | null,
  signal?: AbortSignal,
) {
  return api.get(
    resource +
      "?inbox=1" +
      (before ? "&before=" + encodeURIComponent(before) : ""),
    inboxPage,
    { auth: "required", owner, signal },
  );
}
