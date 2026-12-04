import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { StatusPanel } from "@/components/status-panel";
import { ApiError } from "@/lib/api/client";
import { api, useAccount } from "@/lib/query/provider";
import {
  companionLabels,
  emptyTravelAnswers,
  interestKeys,
  interestLabels,
  paceLabels,
  saveTraveler,
  styleLabels,
  type TravelAnswers,
  type TravelPreference,
} from "@/lib/api/traveler";
import { radius, spacing, useAppTheme } from "@/theme";
import { travelerKey, useTraveler } from "./profile-queries";
import { TravelerIdentityBadge } from "./traveler-identity-badge";

function Choices<K extends string>({
  title,
  options,
  selected,
  onChoose,
}: {
  title: string;
  options: Record<K, string>;
  selected: readonly K[];
  onChoose: (key: K) => void;
}) {
  const { colors, typography } = useAppTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <Text
        accessibilityRole="header"
        style={{ ...typography.label, color: colors.text }}
      >
        {title}
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
        {(Object.keys(options) as K[]).map((key) => {
          const active = selected.includes(key);
          return (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChoose(key)}
              style={{
                minHeight: 48,
                padding: spacing.md,
                justifyContent: "center",
                borderRadius: radius.control,
                backgroundColor: active ? colors.raised : colors.surface,
                borderWidth: 1,
                borderColor: active ? colors.accent : colors.line,
              }}
            >
              <Text
                style={{
                  ...typography.label,
                  color: active ? colors.accent : colors.text,
                }}
              >
                {options[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function useTravelerWrite() {
  const { verifiedOwner: owner } = useAccount();
  const client = useQueryClient();
  const controller = useRef<AbortController | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => () => controller.current?.abort(), [owner]);
  async function write(
    base: TravelPreference | null,
    next: TravelAnswers | "skip",
  ) {
    if (!owner || controller.current) return false;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    try {
      const saved = await saveTraveler(
        api,
        owner,
        base?.version ?? 0,
        next,
        request.signal,
      );
      if (!saved) throw new Error("Missing saved traveler preferences.");
      await client.cancelQueries({ queryKey: travelerKey(owner), exact: true });
      if (request.signal.aborted) return false;
      client.setQueryData(travelerKey(owner), saved);
      return saved;
    } catch (reason) {
      if (!request.signal.aborted) {
        setError(
          reason instanceof ApiError
            ? reason.message
            : "Couldn’t save traveler preferences. Try again.",
        );
        if (reason instanceof ApiError && reason.status === 409)
          void client.invalidateQueries({ queryKey: travelerKey(owner) });
      }
      return false;
    } finally {
      controller.current = null;
      if (!request.signal.aborted) setBusy(false);
    }
  }
  return { write, busy, error, clearError: () => setError("") };
}

function TravelerForm({
  base,
  current,
}: {
  base: TravelPreference | null;
  current: TravelPreference | null;
}) {
  const showDialog = useAppDialog();
  const { colors, typography } = useAppTheme();
  const [draft, setDraft] = useState<TravelAnswers>(base ?? emptyTravelAnswers);
  const { bottom } = useSafeAreaInsets();
  const [version, setVersion] = useState(base?.version ?? 0);
  const { write, busy, error } = useTravelerWrite();
  const changedElsewhere = version !== (current?.version ?? 0);
  return (
    <ScrollView
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: spacing.page + bottom,
        gap: spacing.lg,
      }}
    >
      <TravelerIdentityBadge interests={draft.interests} heading />
      <Choices
        title="Interests"
        options={interestLabels}
        selected={draft.interests}
        onChoose={(key) =>
          setDraft({
            ...draft,
            interests: draft.interests.includes(key)
              ? draft.interests.filter((item) => item !== key)
              : interestKeys.filter(
                  (item) => item === key || draft.interests.includes(item),
                ),
          })
        }
      />
      <Choices
        title="Pace"
        options={paceLabels}
        selected={draft.pace ? [draft.pace] : []}
        onChoose={(key) =>
          setDraft({ ...draft, pace: key === draft.pace ? null : key })
        }
      />
      <Choices
        title="Travel style"
        options={styleLabels}
        selected={draft.style ? [draft.style] : []}
        onChoose={(key) =>
          setDraft({ ...draft, style: key === draft.style ? null : key })
        }
      />
      <Choices
        title="Companions"
        options={companionLabels}
        selected={draft.companion ? [draft.companion] : []}
        onChoose={(key) =>
          setDraft({
            ...draft,
            companion: key === draft.companion ? null : key,
          })
        }
      />
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: colors.danger }}
        >
          {error}
        </Text>
      )}
      {changedElsewhere ? (
        <Action
          label="Reload preferences"
          variant="secondary"
          onPress={() =>
            showDialog(
              "Discard this draft?",
              "Reload your latest traveler preferences.",
              [
                { text: "Keep editing", style: "cancel" },
                {
                  text: "Reload",
                  onPress: () => {
                    setVersion(current?.version ?? 0);
                    setDraft(current ?? emptyTravelAnswers);
                  },
                },
              ],
            )
          }
        />
      ) : (
        <Action
          label="Save preferences"
          busy={busy}
          onPress={async () => {
            if (
              await write(current, {
                ...draft,
                public_badges: current?.public_badges ?? false,
              })
            )
              router.back();
          }}
        />
      )}
    </ScrollView>
  );
}

export function TravelerEditor() {
  const { verifiedOwner: owner } = useAccount();
  const query = useTraveler();
  if (!owner)
    return <StatusPanel title="Check your account to edit preferences" />;
  if (query.data === undefined)
    return (
      <StatusPanel
        title={
          query.isError
            ? "Couldn’t load preferences"
            : "Loading traveler preferences"
        }
        loading={!query.isError}
        onRetry={query.isError ? () => void query.refetch() : undefined}
      />
    );
  return <TravelerForm key={owner} base={query.data} current={query.data} />;
}
