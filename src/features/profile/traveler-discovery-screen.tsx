import { useRef, useState, type ComponentRef } from "react";
import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { useAppDialog } from "@/components/app-dialog";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon, type IconName } from "@/components/icon";
import { StatusPanel } from "@/components/status-panel";
import {
  companionLabels,
  emptyTravelAnswers,
  interestKeys,
  interestLabels,
  paceLabels,
  styleLabels,
  type TravelAnswers,
  type TravelPreference,
  type TravelerInterest,
} from "@/lib/api/traveler";
import { useAccount } from "@/lib/query/provider";
import { brand, radius, spacing, useAppTheme } from "@/theme";
import { useTraveler } from "./profile-queries";
import { useTravelerWrite } from "./traveler-editor";
import { CultureTitlePicker } from "./culture-title-picker";
import { travelerTitle } from "@/lib/api/traveler";
import { TravelerIdentityBadge } from "./traveler-identity-badge";

const photo = require("../../../assets/welcome/palawan-islands.webp");
const steps = [
  {
    label: "Interests",
    title: "What would you like to explore?",
    hint: "Pick as many as you like.",
  },
  {
    label: "Pace",
    title: "What’s your kind of perfect day?",
    hint: "Choose the pace that feels right for you.",
  },
  {
    label: "Travel style",
    title: "What makes a trip memorable?",
    hint: "Choose the one that feels most like you.",
  },
  {
    label: "Companions",
    title: "Who do you usually explore with?",
    hint: "Every answer is optional.",
  },
] as const;
const interestIcons: Record<TravelerInterest, IconName> = {
  beach: "beach",
  river: "river",
  mountain: "hike",
  culture: "culture",
  food: "food",
  coffee: "coffee",
};

function QuizChoices<K extends string>({
  options,
  selected,
  onChoose,
  disabled,
  icons,
}: {
  options: Record<K, string>;
  selected: readonly K[];
  onChoose: (key: K) => void;
  disabled: boolean;
  icons?: Record<K, IconName>;
}) {
  const { colors, typography } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const columns = !!icons && width >= 360 && fontScale < 1.3;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
      {(Object.keys(options) as K[]).map((key) => {
        const active = selected.includes(key);
        const ink = active ? colors.accent : colors.text;
        return (
          <Pressable
            key={key}
            accessibilityRole={icons ? "checkbox" : "radio"}
            accessibilityLabel={options[key]}
            accessibilityState={{ checked: active, disabled }}
            disabled={disabled}
            onPress={() => onChoose(key)}
            style={({ pressed }) => ({
              width: columns ? "47%" : "100%",
              flexGrow: 1,
              minHeight: icons ? 68 : 52,
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.sm,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: active ? colors.accent : colors.line,
              backgroundColor:
                active || pressed ? colors.raised : colors.surface,
            })}
          >
            {icons && <Icon name={icons[key]} color={ink} size={22} />}
            <Text style={{ ...typography.label, color: ink, flex: 1 }}>
              {options[key]}
            </Text>
            {active && <Icon name="check" color={ink} size={17} />}
          </Pressable>
        );
      })}
    </View>
  );
}

function TravelerQuiz({ current }: { current: TravelPreference | null }) {
  const { colors, typography } = useAppTheme();
  const insets = useSafeAreaInsets();
  const dialog = useAppDialog();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [base, setBase] = useState(current);
  const [draft, setDraft] = useState<TravelAnswers>(
    current ?? emptyTravelAnswers,
  );
  const [step, setStep] = useState(0);
  const [result, setResult] = useState<TravelPreference>();
  const { write, busy, error, clearError } = useTravelerWrite();
  const question = steps[step];
  const last = step === steps.length - 1;
  const changedElsewhere = (base?.version ?? 0) !== (current?.version ?? 0);
  const pending = base?.status === "pending";

  function leave() {
    if (router.canGoBack()) router.back();
    else router.replace("/profile");
  }

  function move(next: number) {
    setStep(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function choose<K extends "pace" | "style" | "companion">(
    field: K,
    value: NonNullable<TravelAnswers[K]>,
  ) {
    setDraft((previous) => ({
      ...previous,
      [field]: previous[field] === value ? null : value,
    }));
  }

  async function finish(skip = false) {
    const saved = await write(
      base,
      skip ? "skip" : { ...draft, public_badges: base?.public_badges ?? false },
    );
    if (!saved) return;
    if (skip) leave();
    else {
      setResult(saved);
      scroll.current?.scrollTo({ y: 0, animated: false });
    }
  }

  function reload() {
    dialog(
      "Reload saved preferences?",
      "This will replace the answers on this screen.",
      [
        { text: "Keep my answers", style: "cancel" },
        {
          text: "Reload",
          onPress: () => {
            setBase(current);
            setDraft(current ?? emptyTravelAnswers);
            clearError();
          },
        },
      ],
      true,
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{
          alignSelf: "center",
          width: "100%",
          maxWidth: 560,
          paddingLeft: insets.left + spacing.page,
          paddingRight: insets.right + spacing.page,
          paddingTop: spacing.sm,
          paddingBottom: spacing.page,
          gap: spacing.lg,
        }}
      >
        <View style={styles.cover}>
          <Image
            source={photo}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
        </View>
        {result ? (
          <View style={{ gap: spacing.md }}>
            <EditorialTitle size="display" accessibilityRole="header">
              Your traveler identity
            </EditorialTitle>
            <TravelerIdentityBadge interests={result.interests} />
            {travelerTitle(result.interests).includes(
              "Man/Woman of Culture",
            ) && <CultureTitlePicker />}
            <Text style={{ ...typography.body, color: colors.muted }}>
              You can update your identity anytime in Traveler preferences.
            </Text>
          </View>
        ) : (
          <>
            <View style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: "row", gap: spacing.xs }}>
                {steps.map((item, index) => (
                  <View
                    key={item.label}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: radius.pill,
                      backgroundColor:
                        index <= step ? colors.accent : colors.line,
                    }}
                  />
                ))}
              </View>
              <Text
                accessibilityLiveRegion="polite"
                style={{ ...typography.captionStrong, color: colors.accent }}
              >
                {step + 1} of {steps.length} · {question.label}
              </Text>
              <EditorialTitle size="display" accessibilityRole="header">
                {question.title}
              </EditorialTitle>
              <Text style={{ ...typography.body, color: colors.muted }}>
                {question.hint}
              </Text>
            </View>
            {step === 0 && (
              <QuizChoices
                options={interestLabels}
                selected={draft.interests}
                icons={interestIcons}
                disabled={busy}
                onChoose={(key) =>
                  setDraft((previous) => ({
                    ...previous,
                    interests: previous.interests.includes(key)
                      ? previous.interests.filter(
                          (interest) => interest !== key,
                        )
                      : interestKeys.filter(
                          (interest) =>
                            interest === key ||
                            previous.interests.includes(interest),
                        ),
                  }))
                }
              />
            )}
            {step === 1 && (
              <QuizChoices
                options={paceLabels}
                selected={draft.pace ? [draft.pace] : []}
                disabled={busy}
                onChoose={(key) => choose("pace", key)}
              />
            )}
            {step === 2 && (
              <QuizChoices
                options={styleLabels}
                selected={draft.style ? [draft.style] : []}
                disabled={busy}
                onChoose={(key) => choose("style", key)}
              />
            )}
            {step === 3 && (
              <QuizChoices
                options={companionLabels}
                selected={draft.companion ? [draft.companion] : []}
                disabled={busy}
                onChoose={(key) => choose("companion", key)}
              />
            )}
          </>
        )}
      </ScrollView>
      <View
        style={{
          alignSelf: "center",
          width: "100%",
          maxWidth: 560,
          paddingTop: spacing.sm,
          paddingLeft: insets.left + spacing.page,
          paddingRight: insets.right + spacing.page,
          paddingBottom: insets.bottom + spacing.sm,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderColor: colors.line,
        }}
      >
        {result ? (
          <Action label="Continue" trailingIcon="arrow" onPress={leave} />
        ) : (
          <>
            {!!(changedElsewhere || error) && (
              <Text
                accessibilityRole="alert"
                style={{
                  ...typography.caption,
                  color: colors.danger,
                  marginBottom: spacing.sm,
                }}
              >
                {changedElsewhere
                  ? "Your preferences changed on another device."
                  : error}
              </Text>
            )}
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {step > 0 && (
                <Action
                  label="Back"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => move(step - 1)}
                />
              )}
              <Action
                label={
                  changedElsewhere
                    ? "Reload saved preferences"
                    : last
                      ? "Find my traveler type"
                      : "Continue"
                }
                style={{ flex: 1 }}
                busy={busy}
                onPress={() => {
                  if (changedElsewhere) reload();
                  else if (last) void finish();
                  else move(step + 1);
                }}
              />
            </View>
            <Action
              label={pending ? "Skip for now" : "Cancel quiz"}
              variant="quiet"
              disabled={busy || (pending && changedElsewhere)}
              onPress={() => {
                if (pending) void finish(true);
                else leave();
              }}
            />
          </>
        )}
      </View>
    </View>
  );
}

export function TravelerDiscoveryScreen() {
  const { verifiedOwner } = useAccount();
  const preferences = useTraveler();
  if (!verifiedOwner)
    return (
      <StatusPanel title="Check your account to find your traveler identity" />
    );
  if (preferences.data === undefined)
    return (
      <StatusPanel
        title={
          preferences.isError
            ? "Couldn’t load traveler preferences"
            : "Loading traveler preferences"
        }
        loading={!preferences.isError}
        onRetry={
          preferences.isError ? () => void preferences.refetch() : undefined
        }
      />
    );
  return <TravelerQuiz key={verifiedOwner} current={preferences.data} />;
}

const styles = StyleSheet.create({
  cover: {
    minHeight: 132,
    borderRadius: radius.card,
    overflow: "hidden",
    backgroundColor: brand.photoInk,
  },
});
