import { router, Stack, useIsFocused } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { UnreadDot } from "@/components/unread-dot";
import type { InboxItem } from "@/lib/api/push";
import { useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { useOpenInboxItem, usePushInbox } from "./inbox-queries";
import { openNotification } from "./open-notification";

const date = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function NotificationRow({
  item,
  onOpen,
}: {
  item: InboxItem;
  onOpen: () => void;
}) {
  const { colors, typography } = useAppTheme();
  const unread = !item.opened_at;
  const sent = date.format(new Date(item.created_at));
  const icon =
    item.kind === "promotion"
      ? "compass"
      : item.target?.type === "trip"
        ? "trips"
        : "bell";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        unread ? "Unread" : undefined,
        item.title,
        item.body,
        sent,
      ]
        .filter(Boolean)
        .join(". ")}
      accessibilityHint={
        item.target
          ? "Opens the notification"
          : unread
            ? "Marks as read"
            : undefined
      }
      disabled={!item.target && !unread}
      onPress={onOpen}
      style={({ pressed }) => ({
        minHeight: 76,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: spacing.md,
        padding: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderColor: colors.line,
        backgroundColor: pressed ? colors.raised : colors.surface,
      })}
    >
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: radius.control,
          backgroundColor: colors.raised,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon
          name={icon}
          color={unread ? colors.accent : colors.muted}
          size={18}
        />
      </View>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text style={{ ...typography.labelStrong, color: colors.text }}>
          {item.title}
        </Text>
        {!!item.body && (
          <Text style={{ ...typography.body, color: colors.muted }}>
            {item.body}
          </Text>
        )}
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {sent}
        </Text>
      </View>
      {unread && <UnreadDot style={{ marginTop: spacing.sm }} />}
    </Pressable>
  );
}

export function NotificationInbox() {
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const { verifiedOwner, restoring } = useAccount();
  const focused = useIsFocused();
  const inbox = usePushInbox(focused);
  const markOpened = useOpenInboxItem();
  const [readError, setReadError] = useState(false);
  const items = inbox.data?.pages.flatMap((page) => page.notifications) ?? [];

  function open(item: InboxItem) {
    if (verifiedOwner && !item.opened_at) {
      setReadError(false);
      void markOpened(verifiedOwner, item.id).catch(() => setReadError(true));
    }
    if (item.target) openNotification(item.target);
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: verifiedOwner
            ? () => (
                <RoundAction
                  icon="settings"
                  label="Notification preferences"
                  onPress={() => router.push("/notifications")}
                />
              )
            : undefined,
        }}
      />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <NotificationRow item={item} onOpen={() => open(item)} />
        )}
        contentContainerStyle={{
          width: "100%",
          maxWidth: 640,
          alignSelf: "center",
          flexGrow: 1,
          paddingHorizontal: spacing.page,
          paddingTop: spacing.md,
          paddingBottom: bottom + spacing.page,
        }}
        onRefresh={verifiedOwner ? () => void inbox.refetch() : undefined}
        refreshing={inbox.isRefetching}
        ListHeaderComponent={
          readError ? (
            <Text
              accessibilityLiveRegion="polite"
              style={{
                ...typography.caption,
                color: colors.danger,
                paddingBottom: spacing.md,
              }}
            >
              Couldn’t mark as read. Open the notification again to retry.
            </Text>
          ) : undefined
        }
        ListEmptyComponent={
          restoring || (verifiedOwner && inbox.isPending && !inbox.isPaused) ? (
            <StatusPanel inset={false} title="Loading notifications" loading />
          ) : !verifiedOwner ? (
            <View style={{ gap: spacing.md }}>
              <StatusPanel
                inset={false}
                title="Your notifications"
                message="Sign in to see your trip updates and Palawan offers."
              />
              <Action
                label="Sign in"
                onPress={() => router.push("/sign-in-email")}
              />
            </View>
          ) : inbox.isPaused ? (
            <StatusPanel inset={false} title="Connect to see notifications" />
          ) : inbox.isError ? (
            <StatusPanel
              inset={false}
              title="Couldn’t load notifications"
              onRetry={() => void inbox.refetch()}
            />
          ) : (
            <StatusPanel
              inset={false}
              title="You’re all caught up"
              message="Trip updates and offers will appear here."
            />
          )
        }
        ListFooterComponent={
          inbox.hasNextPage ? (
            <Action
              label={inbox.isFetchNextPageError ? "Try again" : "Load more"}
              onPress={() => void inbox.fetchNextPage()}
              busy={inbox.isFetchingNextPage}
              variant="quiet"
            />
          ) : undefined
        }
      />
    </>
  );
}
