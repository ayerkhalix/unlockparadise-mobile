import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type LayoutRectangle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "react-native-reanimated";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { ApiError } from "@/lib/api/client";
import { reviewHtml, saveReview, type Review } from "@/lib/api/reviews";
import { authStorage } from "@/lib/auth/supabase";
import { guideText } from "@/lib/media/guide-text";
import { api } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { draftKey, loadDraft, type ReviewDraft } from "./review-storage";

function initialDraft(review?: Review): ReviewDraft {
  return {
    rating: review?.rating ?? 0,
    title: review?.title ?? "",
    body: guideText(review?.body),
    updatedAt: review?.updated_at ?? undefined,
  };
}

type Props = {
  owner: string;
  place: string;
  review?: Review;
  onClose: () => void;
  onSaved: (status: Review["status"]) => void;
};

type ReviewField = "title" | "body";

export function ReviewEditor({
  owner,
  place,
  review,
  onClose,
  onSaved,
}: Props) {
  const { colors, typography } = useAppTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const key = draftKey(owner, place, review?.id);
  const [draft, setDraft] = useState<ReviewDraft>();
  const [changed, setChanged] = useState(false);
  const [loadingError, setLoadingError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const form = useRef<ComponentRef<typeof ScrollView>>(null);
  const viewport = useRef({ height: 0, offset: 0 });
  const fieldFrames = useRef<Partial<Record<ReviewField, LayoutRectangle>>>({});
  const focusedField = useRef<ReviewField | null>(null);

  useEffect(() => {
    let mounted = true;
    void loadDraft(key)
      .then((saved) => {
        if (mounted) setDraft(saved ?? initialDraft(review));
      })
      .catch(() => {
        if (mounted) setLoadingError(true);
      });
    return () => {
      mounted = false;
    };
  }, [key, retry, review]);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!changed || !draft || busy) return;
    const timer = setTimeout(() => {
      void authStorage.setItem(key, JSON.stringify(draft)).catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [busy, changed, draft, key]);

  const canEdit = !review || !!review.updated_at;
  const stale = !!draft && !!review && draft.updatedAt !== review.updated_at;
  const remaining = draft
    ? 10000 - reviewHtml(draft.body, review?.body).length
    : 10000;
  const input = {
    ...typography.body,
    color: colors.text,
    padding: spacing.md,
    minHeight: 48,
    backgroundColor: colors.background,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: radius.control,
  };

  async function close() {
    if (active.current || busy) return;
    if (changed && draft) {
      setBusy(true);
      try {
        await authStorage.setItem(key, JSON.stringify(draft));
      } catch {
        setError("Your draft couldn’t be kept. Try again before closing.");
        setBusy(false);
        return;
      }
    }
    onClose();
  }

  async function submit() {
    if (
      !draft ||
      !draft.rating ||
      remaining < 0 ||
      !canEdit ||
      stale ||
      active.current ||
      busy
    )
      return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    Keyboard.dismiss();
    try {
      await authStorage.setItem(key, JSON.stringify(draft));
      if (controller.signal.aborted) return;
      const saved = await saveReview(
        api,
        owner,
        place,
        draft,
        review?.updated_at
          ? { id: review.id, updated_at: review.updated_at, body: review.body }
          : undefined,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      await authStorage.removeItem(key).catch(() => {});
      onSaved(saved.data.status);
    } catch (reason) {
      if (controller.signal.aborted) return;
      setError(
        reason instanceof ApiError && reason.status === 409
          ? review
            ? "This review changed on the website or another device. Your draft is kept. Close this screen and reload the reviews before editing again."
            : "A review for this destination already exists. Your draft is kept. Close this screen and reload your review."
          : reason instanceof ApiError && reason.status === 403
            ? "This account can’t submit a review for this destination."
            : "Your review couldn’t be confirmed. Your draft is still here.",
      );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      active.current = null;
    }
  }

  function change(fields: Partial<ReviewDraft>) {
    setDraft((current) => (current ? { ...current, ...fields } : current));
    setChanged(true);
  }

  function revealFocusedField() {
    const field = focusedField.current;
    const frame = field && fieldFrames.current[field];
    const { height, offset } = viewport.current;
    if (!frame || !height) return;

    const top = Math.max(0, frame.y - spacing.xs);
    const bottom = Math.min(frame.y + frame.height + spacing.xs, top + height);
    const nextOffset = Math.min(Math.max(offset, bottom - height), top);
    if (nextOffset !== offset) {
      form.current?.scrollTo({ y: nextOffset, animated: !reduceMotion });
    }
  }

  function focusField(field: ReviewField) {
    focusedField.current = field;
    revealFocusedField();
  }

  function blurField(field: ReviewField) {
    if (focusedField.current === field) focusedField.current = null;
  }

  return (
    <Modal
      visible
      transparent
      animationType={reduceMotion ? "none" : "slide"}
      presentationStyle="overFullScreen"
      onRequestClose={() => {
        if (Keyboard.isVisible()) Keyboard.dismiss();
        else void close();
      }}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={{
          flex: 1,
          justifyContent: "flex-end",
          paddingTop: insets.top + spacing.md,
          backgroundColor: "rgba(7, 14, 21, 0.55)",
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: "100%",
            flexShrink: 1,
            width: "100%",
            maxWidth: 600,
            alignSelf: "center",
            backgroundColor: colors.surface,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            overflow: "hidden",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              paddingHorizontal: spacing.page,
              paddingTop: spacing.sm,
              gap: spacing.sm,
            }}
          >
            <EditorialTitle
              accessibilityRole="header"
              size="title"
              style={{ flex: 1 }}
            >
              {review ? "Edit review" : "Write a review"}
            </EditorialTitle>
            <RoundAction
              icon="close"
              label={changed ? "Keep draft and close" : "Close review editor"}
              busy={busy}
              onPress={() => void close()}
            />
          </View>
          <ScrollView
            ref={form}
            style={{ flexGrow: 0, flexShrink: 1 }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="none"
            onLayout={({ nativeEvent }) => {
              viewport.current.height = nativeEvent.layout.height;
              revealFocusedField();
            }}
            onScroll={({ nativeEvent }) => {
              viewport.current.offset = nativeEvent.contentOffset.y;
            }}
            scrollEventThrottle={32}
            contentContainerStyle={{
              padding: spacing.page,
              paddingTop: spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.xl),
              gap: spacing.md,
            }}
          >
            {loadingError ? (
              <Action
                label="Retry loading draft"
                variant="secondary"
                onPress={() => {
                  setLoadingError(false);
                  setRetry((value) => value + 1);
                }}
              />
            ) : draft ? (
              <>
                <Text style={{ ...typography.label, color: colors.text }}>
                  Rating
                </Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <Pressable
                      key={value}
                      accessibilityRole="radio"
                      accessibilityLabel={`${value} ${value === 1 ? "star" : "stars"}`}
                      accessibilityState={{
                        checked: draft.rating === value,
                        disabled: busy,
                      }}
                      disabled={busy}
                      onPress={() => change({ rating: value })}
                      style={{
                        minWidth: 48,
                        minHeight: 48,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Icon
                        name={value <= draft.rating ? "starFilled" : "star"}
                        color={
                          value <= draft.rating ? colors.rating : colors.muted
                        }
                      />
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  accessibilityLabel="Review title"
                  placeholder="Title (optional)"
                  placeholderTextColor={colors.muted}
                  style={input}
                  value={draft.title}
                  onLayout={({ nativeEvent }) => {
                    fieldFrames.current.title = nativeEvent.layout;
                  }}
                  onFocus={() => focusField("title")}
                  onBlur={() => blurField("title")}
                  onChangeText={(title) => change({ title })}
                  editable={!busy}
                  maxLength={80}
                />
                <TextInput
                  accessibilityLabel="Your review"
                  placeholder="Share your experience (optional)"
                  placeholderTextColor={colors.muted}
                  style={[input, { height: 144, textAlignVertical: "top" }]}
                  value={draft.body}
                  multiline
                  onLayout={({ nativeEvent }) => {
                    fieldFrames.current.body = nativeEvent.layout;
                  }}
                  onFocus={() => focusField("body")}
                  onBlur={() => blurField("body")}
                  onChangeText={(body) => change({ body })}
                  editable={!busy}
                  maxLength={10000}
                />
                {(error || stale || remaining < 0) && (
                  <Text
                    accessibilityRole="alert"
                    style={{ ...typography.body, color: colors.danger }}
                  >
                    {error ||
                      (stale
                        ? "This review changed after your draft was saved. You can copy your text or load the current review."
                        : "This review is too long. Shorten the text before submitting.")}
                  </Text>
                )}
                {stale && (
                  <Action
                    label="Load current review"
                    variant="secondary"
                    disabled={busy}
                    onPress={() => {
                      setDraft(initialDraft(review));
                      setChanged(true);
                      setError("");
                    }}
                  />
                )}
                <Action
                  label={review ? "Save review" : "Submit review"}
                  busy={busy}
                  disabled={!draft.rating || remaining < 0 || stale || !canEdit}
                  onPress={() => void submit()}
                />
              </>
            ) : (
              <Text style={{ ...typography.body, color: colors.muted }}>
                Loading your draft…
              </Text>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
