import { useEffect, useRef, useState, type ComponentRef } from "react";
import { useInputReveal } from "@/lib/use-input-reveal";
import {
  Modal,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { GestureDetector } from "react-native-gesture-handler";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import type { SheetScroll } from "@/components/snap-sheet";
import { StatusPanel } from "@/components/status-panel";
import { ProfileAvatar } from "@/features/profile/avatar";
import { config } from "@/lib/api/config";
import { ApiError } from "@/lib/api/client";
import {
  deleteReview,
  getReviews,
  likeReview,
  reportReview,
  reviewEngagement,
  reviewRating,
  type Review,
} from "@/lib/api/reviews";
import { readCultureTitle } from "@/lib/culture-title";
import { travelerBadgeTitle } from "@/lib/api/traveler";
import { authStorage, getAccessToken, supabase } from "@/lib/auth/supabase";
import { guideText } from "@/lib/media/guide-text";
import { api, useAccount } from "@/lib/query/provider";
import { motion, radius, spacing, useAppTheme } from "@/theme";
import { ReviewEditor } from "./review-editor";
import { draftKey, hiddenAuthors, saveHiddenAuthors } from "./review-storage";

const dateFormat = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeZone: "Asia/Manila",
});
const writeLevel = z.object({ value: z.enum(["member", "vip"]) });
const fadeIn = FadeIn.duration(motion.reveal).reduceMotion(ReduceMotion.System);
const awaiting = {
  pending: "Awaiting approval",
  rejected: "Review declined",
  approved: "Review published",
};

function ReviewCard({
  review,
  own,
  engagement,
  hidden,
  busy,
  onMenu,
  onLike,
}: {
  review: Review;
  own: boolean;
  engagement?: z.infer<typeof reviewEngagement>[number];
  hidden: boolean;
  busy: boolean;
  onMenu: () => void;
  onLike: () => void;
}) {
  const { colors, typography } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const { identity } = useAccount();
  const name = review.author_name.trim() || "Explorer";
  const body = guideText(review.body);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();
  const traveler =
    review.traveler_identity?.review_id === review.id
      ? travelerBadgeTitle(review.traveler_identity.archetype)?.replace(
          "Man/Woman of Culture",
          readCultureTitle(own ? identity?.cultureTitle : undefined) ??
            "Culture Explorer",
        )
      : null;
  return (
    <View
      style={{
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderColor: colors.line,
        gap: spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          gap: spacing.sm,
        }}
      >
        {review.avatar && !failed ? (
          <Image
            source={new URL(review.avatar, config.apiBaseUrl).href}
            style={{ width: 40, height: 40, borderRadius: radius.pill }}
            cachePolicy="none"
            contentFit="cover"
            onError={() => setFailed(true)}
          />
        ) : own ? (
          <ProfileAvatar size={40} />
        ) : (
          <View
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.pill,
              backgroundColor: colors.raised,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text
              maxFontSizeMultiplier={1}
              style={{ ...typography.label, color: colors.accent }}
            >
              {initials}
            </Text>
          </View>
        )}
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={{ ...typography.label, color: colors.text }}>
            {name}
          </Text>
          {!!traveler && (
            <Text style={{ ...typography.caption, color: colors.accent }}>
              {traveler}
            </Text>
          )}
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {dateFormat.format(new Date(review.created_at))}
          </Text>
        </View>
        <RoundAction
          icon="more"
          label={own ? "Manage your review" : `Options for review by ${name}`}
          onPress={onMenu}
        />
      </View>
      {!!review.rating && (
        <Text
          accessibilityLabel={`${review.rating} out of five stars`}
          style={{ ...typography.label, color: colors.rating }}
        >
          {"★".repeat(review.rating)}
          {"☆".repeat(5 - review.rating)}
        </Text>
      )}
      {!!review.title?.trim() && (
        <EditorialTitle size="card">{review.title}</EditorialTitle>
      )}
      {!!body && (
        <Text selectable style={{ ...typography.body, color: colors.text }}>
          {body}
        </Text>
      )}
      {own && review.status !== "approved" && (
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {awaiting[review.status]}
        </Text>
      )}
      {hidden && (
        <Text style={{ ...typography.caption, color: colors.muted }}>
          Hidden on this device
        </Text>
      )}
      {engagement && review.status === "approved" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            engagement.liked ? "Unlike review" : "Like review"
          }
          accessibilityState={{
            selected: engagement.liked,
            disabled: busy,
            busy,
          }}
          disabled={busy}
          onPress={onLike}
          style={({ pressed }) => ({
            alignSelf: "flex-start",
            minHeight: 48,
            paddingHorizontal: spacing.sm,
            flexDirection: "row",
            gap: spacing.sm,
            alignItems: "center",
            opacity: pressed ? 0.65 : 1,
          })}
        >
          <Icon
            name={engagement.liked ? "heartFilled" : "heart"}
            size={18}
            color={engagement.liked ? colors.liked : colors.accent}
          />
          <Text style={{ ...typography.label, color: colors.text }}>
            {engagement.likes}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function DestinationReviewFeed({
  owner,
  place,
  scroll,
}: {
  owner: string;
  place: string;
  scroll: SheetScroll;
}) {
  const showDialog = useAppDialog();
  const { colors, typography } = useAppTheme();
  const { top, bottom } = useSafeAreaInsets();
  const { identity, premium, profile } = useAccount();
  const queryClient = useQueryClient();
  const reviewKey = ["account", owner, "reviews", place] as const;
  const likePrefix = ["account", owner, "review-engagement", place] as const;
  const hiddenKey = ["account", owner, "review-hidden"] as const;
  const [editor, setEditor] = useState<Review | "new">();
  const [report, setReport] = useState<Review>();
  const reportForm = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(reportForm);
  const [reason, setReason] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  const reviews = useQuery({
    queryKey: reviewKey,
    queryFn: ({ signal }) => getReviews(api, owner, place, signal),
  });
  const level = useQuery({
    queryKey: ["account", owner, "review-write-level"],
    queryFn: async ({ signal }) => {
      if (!supabase || !(await getAccessToken(owner)))
        throw new Error("Account access expired.");
      const result = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "review_write_level")
        .abortSignal(signal)
        .single();
      if (result.error) throw new Error("Couldn’t verify who can review.");
      return writeLevel.parse(result.data).value;
    },
  });
  const hidden = useQuery({
    queryKey: hiddenKey,
    queryFn: () => hiddenAuthors(owner),
  });
  const approved = (reviews.data ?? [])
    .filter((review) => review.status === "approved")
    .map((review) => review.id);
  const engagement = useQuery({
    queryKey: [...likePrefix, approved],
    enabled: approved.length > 0,
    queryFn: async ({ signal }) => {
      if (!supabase || !(await getAccessToken(owner)))
        throw new Error("Account access expired.");
      const result = await supabase
        .rpc("review_like_counts", { review_ids: approved })
        .abortSignal(signal);
      if (result.error) throw new Error("Couldn’t get review likes.");
      return reviewEngagement.parse(result.data);
    },
  });
  const likeById = new Map(
    engagement.data?.map((entry) => [entry.review_id, entry]),
  );
  const canWrite = premium || (!level.isError && level.data === "member");
  const hasReview = reviews.data?.some((review) => review.user_id === owner);
  const rating = reviewRating(reviews.data ?? []);
  const hiddenSet = new Set(hidden.data);
  const visible = hidden.isSuccess
    ? (reviews.data ?? []).filter(
        (review) =>
          showHidden || !review.user_id || !hiddenSet.has(review.user_id),
      )
    : [];
  const empty = reviews.isSuccess && hidden.isSuccess && !reviews.data.length;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewKey }),
      queryClient.invalidateQueries({ queryKey: likePrefix }),
    ]);
  }

  async function run(
    id: string,
    action: (signal: AbortSignal) => Promise<void>,
    message: string,
  ) {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(id);
    setError("");
    setNotice("");
    try {
      await action(controller.signal);
      if (!controller.signal.aborted) setNotice(message);
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof ApiError && cause.status === 429
            ? "Too many requests. Try again later."
            : "The action couldn’t be confirmed. Please try again.",
        );
    } finally {
      if (!controller.signal.aborted) setBusy(undefined);
      active.current = null;
    }
  }

  function toggleHidden(author: string) {
    const wasHidden = hiddenSet.has(author);
    void run(
      author,
      async (signal) => {
        const updated = wasHidden
          ? [...hiddenSet].filter((value) => value !== author)
          : [...hiddenSet, author];
        await saveHiddenAuthors(owner, updated);
        if (!signal.aborted) queryClient.setQueryData(hiddenKey, updated);
      },
      wasHidden ? "Author is visible again." : "Author hidden on this device.",
    );
  }

  function menu(review: Review) {
    if (busy) return;
    const cancel = { text: "Cancel", style: "cancel" as const };
    if (review.user_id === owner) {
      showDialog("Manage your review", undefined, [
        ...(canWrite && review.updated_at
          ? [{ text: "Edit", onPress: () => setEditor(review) }]
          : []),
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            showDialog(
              "Delete this review?",
              "The review and its likes will be removed.",
              [
                cancel,
                {
                  text: "Delete review",
                  style: "destructive",
                  onPress: () =>
                    void run(
                      review.id,
                      async (signal) => {
                        await deleteReview(api, owner, review.id, signal);
                        await authStorage
                          .removeItem(draftKey(owner, place, review.id))
                          .catch(() => {});
                        if (!signal.aborted) await refresh();
                      },
                      "Review deleted.",
                    ),
                },
              ],
            ),
        },
        cancel,
      ]);
      return;
    }
    const author = review.user_id;
    showDialog("Review options", undefined, [
      {
        text: "Report",
        onPress: () => {
          setReason("");
          setError("");
          setReport(review);
        },
      },
      ...(author
        ? [
            {
              text: hiddenSet.has(author) ? "Unhide author" : "Hide author",
              onPress: () => toggleHidden(author),
            },
          ]
        : []),
      cancel,
    ]);
  }

  const feedback = {
    ...typography.body,
    color: error ? colors.danger : colors.muted,
  };
  const showWrite = reviews.isSuccess && !hasReview && canWrite;
  const writeReview = showWrite && (
    <Action
      label="Write a review"
      trailingIcon="edit"
      disabled={!!busy || reviews.isFetching}
      onPress={() => setEditor("new")}
    />
  );
  return (
    <Animated.View entering={fadeIn} style={{ flex: 1 }}>
      <GestureDetector gesture={scroll.gesture}>
        <Animated.FlatList
          data={visible}
          keyExtractor={(review) => review.id}
          scrollEnabled={scroll.enabled}
          nestedScrollEnabled
          removeClippedSubviews={false}
          scrollEventThrottle={16}
          onScroll={scroll.onScroll}
          keyboardShouldPersistTaps="handled"
          refreshing={reviews.isRefetching}
          onRefresh={() => void refresh()}
          contentContainerStyle={{
            padding: spacing.page,
            gap: spacing.md,
            paddingBottom: spacing.xl,
          }}
          ListHeaderComponent={
            <View style={{ gap: spacing.md }}>
              {empty ? (
                <View
                  style={{
                    padding: spacing.page,
                    gap: spacing.sm,
                    borderRadius: radius.card,
                    borderCurve: "continuous",
                    backgroundColor: colors.raised,
                    borderWidth: 1,
                    borderColor: colors.line,
                  }}
                >
                  <Icon name="star" size={24} color={colors.rating} />
                  <EditorialTitle accessibilityRole="header" size="section">
                    {showWrite
                      ? "Be the first to share your experience"
                      : "No reviews yet"}
                  </EditorialTitle>
                  {showWrite && (
                    <>
                      <Text style={{ ...typography.body, color: colors.muted }}>
                        Visited this destination? Help other travelers discover
                        what makes it special.
                      </Text>
                      <View
                        style={{
                          alignSelf: "flex-start",
                          marginTop: spacing.xs,
                        }}
                      >
                        {writeReview}
                      </View>
                    </>
                  )}
                </View>
              ) : (
                <EditorialTitle accessibilityRole="header" size="section">
                  Traveler reviews
                </EditorialTitle>
              )}
              {rating && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: spacing.sm,
                  }}
                >
                  <Icon name="starFilled" size={20} color={colors.rating} />
                  <Text
                    style={{ ...typography.labelStrong, color: colors.text }}
                  >
                    {rating.average.toFixed(1)} out of 5
                  </Text>
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {rating.count}{" "}
                    {reviews.data?.length === 100 ? "recent " : ""}
                    {rating.count === 1 ? "rating" : "ratings"}
                  </Text>
                </View>
              )}
              {((!empty && showWrite) || !!hidden.data?.length) && (
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: spacing.sm,
                  }}
                >
                  {!empty && writeReview}
                  {!!hidden.data?.length && (
                    <Action
                      label={
                        showHidden
                          ? "Hide filtered reviews"
                          : "Show hidden authors"
                      }
                      variant="quiet"
                      onPress={() => setShowHidden((current) => !current)}
                    />
                  )}
                </View>
              )}
              {level.isError && !premium && (
                <Action
                  label="Retry review access"
                  variant="quiet"
                  onPress={() => void level.refetch()}
                />
              )}
              {level.data === "vip" && !premium && (
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  Writing a review requires Explorer+.
                </Text>
              )}
              {engagement.isError && (
                <Action
                  label="Retry review likes"
                  variant="quiet"
                  onPress={() => void engagement.refetch()}
                />
              )}
              {(error || notice) && !report && (
                <Text accessibilityLiveRegion="polite" style={feedback}>
                  {error || notice}
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            reviews.isPending || hidden.isPending ? (
              <StatusPanel title="Loading reviews" loading />
            ) : reviews.isError || hidden.isError ? (
              <StatusPanel
                title="Reviews couldn’t load"
                onRetry={() => {
                  void refresh();
                  void hidden.refetch();
                }}
              />
            ) : empty ? undefined : (
              <StatusPanel inset={false} title="No visible reviews" />
            )
          }
          renderItem={({ item }) => (
            <ReviewCard
              review={item}
              own={item.user_id === owner}
              engagement={likeById.get(item.id)}
              hidden={!!item.user_id && hiddenSet.has(item.user_id)}
              busy={!!busy}
              onMenu={() => menu(item)}
              onLike={() => {
                const previous = likeById.get(item.id);
                if (!previous) return;
                void run(
                  item.id,
                  async (signal) => {
                    await likeReview(
                      api,
                      owner,
                      item.id,
                      !previous.liked,
                      signal,
                    );
                    if (!signal.aborted)
                      await queryClient.invalidateQueries({
                        queryKey: likePrefix,
                      });
                  },
                  previous.liked ? "Like removed." : "Review liked.",
                );
              }}
            />
          )}
        />
      </GestureDetector>
      {editor && (
        <ReviewEditor
          key={editor === "new" ? editor : editor.id}
          owner={owner}
          place={place}
          review={editor === "new" ? undefined : editor}
          onClose={() => setEditor(undefined)}
          onSaved={(status) => {
            void refresh();
            setNotice(awaiting[status]);
            setEditor(undefined);
          }}
        />
      )}
      {report && (
        <Modal
          visible
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => {
            if (!busy) setReport(undefined);
          }}
        >
          <KeyboardAvoidingView
            style={{ flex: 1, backgroundColor: colors.surface }}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
          >
            <ScrollView
              ref={reportForm}
              {...keyboard.scrollProps}
              keyboardDismissMode="on-drag"
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: spacing.page,
                paddingTop: Math.max(top, spacing.page),
                paddingBottom:
                  Math.max(bottom, spacing.page) + keyboard.keyboardOverlap,
                gap: spacing.md,
              }}
            >
              <EditorialTitle accessibilityRole="header" size="title">
                Report review
              </EditorialTitle>
              <Text style={{ ...typography.body, color: colors.muted }}>
                Tell Unlock Paradise support what needs attention. Support may
                reply to your account email.
              </Text>
              <TextInput
                accessibilityLabel="Report reason"
                placeholder="Reason for reporting"
                placeholderTextColor={colors.muted}
                multiline
                maxLength={1000}
                value={reason}
                onChangeText={setReason}
                editable={!busy}
                style={{
                  ...typography.body,
                  color: colors.text,
                  backgroundColor: colors.background,
                  padding: spacing.md,
                  borderRadius: radius.control,
                  minHeight: 128,
                  textAlignVertical: "top",
                }}
              />
              {!!error && (
                <Text accessibilityRole="alert" style={feedback}>
                  {error}
                </Text>
              )}
              {!identity?.email && (
                <Text style={{ ...typography.body, color: colors.muted }}>
                  An account email is needed to send this report.
                </Text>
              )}
              <Action
                label="Send report"
                disabled={!reason.trim() || !identity?.email}
                busy={!!busy}
                onPress={() => {
                  const email = identity?.email;
                  if (!email) return;
                  void run(
                    report.id,
                    async (signal) => {
                      await reportReview(
                        api,
                        owner,
                        profile?.data.display_name ?? "Explorer",
                        email,
                        report.id,
                        reason,
                        signal,
                      );
                      if (!signal.aborted) setReport(undefined);
                    },
                    "Report received by support.",
                  );
                }}
              />
              <Action
                label="Cancel"
                variant="quiet"
                disabled={!!busy}
                onPress={() => {
                  setReport(undefined);
                  setError("");
                }}
              />
            </ScrollView>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </Animated.View>
  );
}
