import { useRef, useState, type ComponentRef } from "react";
import { useInputReveal } from "@/lib/use-input-reveal";
import {
  Keyboard,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { File } from "expo-file-system";
import type { ImagePickerAsset } from "expo-image-picker";
import { Action } from "@/components/action";
import { WebsiteAction } from "./website-action";
import { EditorialTitle } from "@/components/editorial-title";
import { StatusPanel } from "@/components/status-panel";
import { openAccountWebsite } from "@/lib/auth/actions";
import { useAccount } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";
import { ProfileAvatar } from "./avatar";
import { AccountPanel } from "./account-panel";
import {
  useProfilePhoto,
  useProfileWrite,
  useTraveler,
} from "./profile-queries";
import { useTravelerWrite } from "./traveler-editor";

function AccountSettingsForm({ currentName }: { currentName: string }) {
  const { colors, scheme, typography } = useAppTheme();
  const form = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(form);
  const [name, setName] = useState(currentName);
  const [photo, setPhoto] = useState<ImagePickerAsset>();
  const [notice, setNotice] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [picking, setPicking] = useState(false);
  const [websiteError, setWebsiteError] = useState("");
  const update = useProfileWrite();
  const avatar = useProfilePhoto();
  const traveler = useTraveler();
  const privacy = useTravelerWrite();
  const value = name.trim();
  async function choosePhoto() {
    if (picking || update.busy) return;
    Keyboard.dismiss();
    setPicking(true);
    setPhotoError("");
    setNotice("");
    try {
      const picker = await import("expo-image-picker");
      const result = await picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });
      if (result.canceled) return;
      const selected = result.assets[0];
      const file = new File(selected.uri);
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setPhotoError("Choose a JPG, PNG or WebP photo.");
        return;
      }
      if (file.size < 1 || file.size > 8 * 1024 * 1024) {
        setPhotoError("Choose a photo up to 8 MB.");
        return;
      }
      setPhoto(selected);
    } catch {
      setPhotoError("The photo picker couldn’t open. Try again.");
    } finally {
      setPicking(false);
    }
  }
  async function savePhoto() {
    if (!photo) return;
    setNotice("");
    try {
      const file = new File(photo.uri);
      const body = new FormData();
      body.append("file", file, file.name);
      const result = await update.upload(body);
      if (result) {
        setPhoto(undefined);
        setNotice(result.message);
      }
    } catch {
      setPhotoError("The selected photo is unavailable. Choose it again.");
    }
  }
  return (
    <ScrollView
      ref={form}
      {...keyboard.scrollProps}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        padding: spacing.page,
        paddingBottom: spacing.page + keyboard.keyboardOverlap,
        gap: spacing.lg,
      }}
    >
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radius.card,
          padding: spacing.page,
          gap: spacing.md,
        }}
      >
        <EditorialTitle size="section" accessibilityRole="header">
          Public profile
        </EditorialTitle>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            flexWrap: "wrap",
            gap: spacing.md,
          }}
        >
          <ProfileAvatar preview={photo?.uri} />
          <Action
            label="Choose photo"
            variant="secondary"
            busy={picking}
            disabled={update.busy}
            onPress={() => void choosePhoto()}
          />
        </View>
        <Text style={{ ...typography.caption, color: colors.muted }}>
          Your approved profile photo is public.
        </Text>
        {avatar.data?.pending_media_id && !photo && (
          <Text style={{ ...typography.caption, color: colors.muted }}>
            Photo awaiting approval
          </Text>
        )}
        {avatar.isError && (
          <Action
            label="Retry photo"
            variant="quiet"
            onPress={() => void avatar.refetch()}
          />
        )}
        {!!photo && (
          <View
            style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
          >
            <Action
              label="Upload photo"
              busy={update.busy}
              onPress={() => void savePhoto()}
            />
            <Action
              label="Cancel photo"
              variant="quiet"
              disabled={update.busy}
              onPress={() => setPhoto(undefined)}
            />
          </View>
        )}
        {!!photoError && (
          <Text
            accessibilityRole="alert"
            style={{ ...typography.body, color: colors.danger }}
          >
            {photoError}
          </Text>
        )}
        <Text style={{ ...typography.label, color: colors.text }}>
          Display name
        </Text>
        <TextInput
          accessibilityLabel="Display name"
          autoComplete="name"
          maxLength={40}
          value={name}
          onChangeText={setName}
          editable={!update.busy}
          style={{
            ...typography.body,
            color: colors.text,
            backgroundColor: colors.background,
            minHeight: 48,
            paddingHorizontal: spacing.md,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: colors.line,
          }}
        />
        <Action
          label="Save name"
          variant="secondary"
          busy={update.busy && !photo}
          disabled={update.busy || value.length < 2 || value === currentName}
          onPress={async () => {
            Keyboard.dismiss();
            setNotice("");
            if (await update.save({ display_name: value })) {
              setName(value);
              setNotice("Name updated.");
            }
          }}
        />
        {!!update.error && (
          <Text
            accessibilityRole="alert"
            style={{ ...typography.body, color: colors.danger }}
          >
            {update.error}
          </Text>
        )}
        {!!notice && (
          <Text
            accessibilityLiveRegion="polite"
            style={{ ...typography.body, color: colors.accent }}
          >
            {notice}
          </Text>
        )}
      </View>
      <View
        style={{
          gap: spacing.sm,
          padding: spacing.page,
          backgroundColor: colors.surface,
          borderRadius: radius.card,
        }}
      >
        <EditorialTitle size="section" accessibilityRole="header">
          Privacy
        </EditorialTitle>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.md,
          }}
        >
          <Text style={{ ...typography.body, color: colors.text, flex: 1 }}>
            Show my traveler identity on reviews
          </Text>
          <Switch
            accessibilityLabel="Show my traveler identity on reviews"
            value={traveler.data?.public_badges ?? false}
            disabled={
              !traveler.data ||
              traveler.data.status !== "completed" ||
              privacy.busy ||
              traveler.isError
            }
            trackColor={{ true: colors.accent }}
            thumbColor={scheme === "dark" ? colors.text : undefined}
            onValueChange={(enabled) => {
              if (traveler.data)
                void privacy.write(traveler.data, {
                  interests: traveler.data.interests,
                  pace: traveler.data.pace,
                  style: traveler.data.style,
                  companion: traveler.data.companion,
                  public_badges: enabled,
                });
            }}
          />
        </View>
        {traveler.isError && (
          <Action
            label="Retry privacy settings"
            variant="quiet"
            onPress={() => void traveler.refetch()}
          />
        )}
        {!!privacy.error && (
          <Text
            accessibilityRole="alert"
            style={{ ...typography.body, color: colors.danger }}
          >
            {privacy.error}
          </Text>
        )}
      </View>
      <Action
        label="Reset password"
        variant="secondary"
        onPress={() =>
          void openAccountWebsite("/forgot-password/").catch(() =>
            setWebsiteError("The website couldn’t open."),
          )
        }
      />
      {!!websiteError && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {websiteError}
        </Text>
      )}
      <AccountPanel />
      <View
        style={{
          gap: spacing.sm,
          padding: spacing.page,
          backgroundColor: colors.surface,
          borderRadius: radius.card,
        }}
      >
        <EditorialTitle size="section" accessibilityRole="header">
          Account deletion
        </EditorialTitle>
        <Text style={{ ...typography.body, color: colors.muted }}>
          Contact support to request deletion of your account and associated
          data.
        </Text>
        <WebsiteAction
          label="Email about account deletion"
          destination="account-deletion-help"
        />
      </View>
    </ScrollView>
  );
}

export function AccountSettings() {
  const { verifiedOwner: owner, profile } = useAccount();
  if (!owner || !profile)
    return <StatusPanel title="Check your account to edit settings" />;
  return (
    <AccountSettingsForm key={owner} currentName={profile.data.display_name} />
  );
}
