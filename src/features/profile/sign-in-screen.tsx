import { useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useNavigation } from "expo-router";
import { z } from "zod";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import {
  nativeGoogleEnabled,
  openAccountWebsite,
  signInWithGoogle,
} from "@/lib/auth/actions";
import { supabase } from "@/lib/auth/supabase";
import { useAccount } from "@/lib/query/provider";
import { radius, spacing, typography, useAppTheme } from "@/theme";

const emailAddress = z.email().max(254);

export function SignInScreen() {
  const { colors } = useAppTheme();
  const { identity, restoring } = useAccount();
  const navigation = useNavigation();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [focusedField, setFocusedField] = useState<"email" | "password">();
  const finish = () => {
    if (navigation.isFocused()) {
      if (router.canGoBack()) router.back();
      else router.replace("/profile");
    }
  };
  async function signIn(method: "email" | "google") {
    if (pending.current || restoring || !supabase) return;
    const address = email.trim();
    if (
      method === "email" &&
      (!emailAddress.safeParse(address).success || !password)
    ) {
      setMessage("Enter your email address and password.");
      return;
    }
    pending.current = true;
    Keyboard.dismiss();
    setBusy(method);
    setMessage("");
    try {
      if (method === "google") {
        const result = await signInWithGoogle();
        if (result === "signed-in") finish();
        else if (result !== "cancelled")
          setMessage("Google sign-in couldn’t finish. Try email sign-in.");
        return;
      }
      const result = await supabase.auth.signInWithPassword({
        email: address,
        password,
      });
      setPassword("");
      if (!result.error && result.data.session) finish();
      else if (result.error?.status === 429)
        setMessage("Too many attempts. Wait a moment and try again.");
      else if (
        (result.error?.status ?? 0) >= 500 ||
        result.error?.name === "AuthRetryableFetchError"
      )
        setMessage(
          "Sign-in couldn’t connect. Check your connection and try again.",
        );
      else
        setMessage(
          "Email or password is incorrect, or your email still needs confirmation.",
        );
    } catch {
      setPassword("");
      setMessage("Sign-in couldn’t finish. Try again.");
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }
  function website(path: "/join/" | "/forgot-password/" | "/login/") {
    void openAccountWebsite(path).catch(() =>
      setMessage("The website couldn’t open. Try again."),
    );
  }
  const inputStyle = {
    ...typography.body,
    color: colors.text,
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  };
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
    >
      <EditorialTitle size="display" accessibilityRole="header">
        Sign in
      </EditorialTitle>
      {Platform.OS === "web" ? (
        <>
          <Text style={{ ...typography.body, color: colors.muted }}>
            Use the Unlock Paradise website to access your account.
          </Text>
          <Action
            label="Sign in on the website"
            onPress={() => website("/login/")}
          />
          {!!message && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {message}
            </Text>
          )}
        </>
      ) : identity ? (
        <Action label="Continue" onPress={finish} />
      ) : (
        <>
          <Text style={{ ...typography.body, color: colors.muted }}>
            Use your existing Unlock Paradise account.
          </Text>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.label, color: colors.text }}>
              Email
            </Text>
            <TextInput
              accessibilityLabel="Email"
              value={email}
              onChangeText={setEmail}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              underlineColorAndroid="transparent"
              keyboardType="email-address"
              returnKeyType="next"
              maxLength={254}
              editable={!busy}
              onSubmitEditing={() => passwordInput.current?.focus()}
              onFocus={() => setFocusedField("email")}
              onBlur={() => setFocusedField(undefined)}
              style={[
                inputStyle,
                focusedField === "email" && { borderColor: colors.accent },
              ]}
            />
          </View>
          <View style={{ gap: spacing.xs }}>
            <Text style={{ ...typography.label, color: colors.text }}>
              Password
            </Text>
            <TextInput
              ref={passwordInput}
              accessibilityLabel="Password"
              value={password}
              onChangeText={setPassword}
              autoComplete="current-password"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              underlineColorAndroid="transparent"
              returnKeyType="go"
              maxLength={200}
              editable={!busy}
              onSubmitEditing={() => void signIn("email")}
              onFocus={() => setFocusedField("password")}
              onBlur={() => setFocusedField(undefined)}
              style={[
                inputStyle,
                focusedField === "password" && { borderColor: colors.accent },
              ]}
            />
          </View>
          {!!message && (
            <Text
              accessibilityRole="alert"
              style={{ ...typography.body, color: colors.danger }}
            >
              {message}
            </Text>
          )}
          {supabase ? (
            <Action
              label="Sign in with email"
              busy={restoring || busy !== null}
              onPress={() => void signIn("email")}
            />
          ) : (
            <Text style={{ ...typography.body, color: colors.muted }}>
              Sign-in is unavailable in this build.
            </Text>
          )}
          <View
            style={{
              borderTopWidth: 1,
              borderTopColor: colors.line,
              paddingTop: spacing.md,
            }}
          >
            {nativeGoogleEnabled ? (
              <Action
                label="Continue with Google"
                variant="secondary"
                busy={busy !== null}
                onPress={() => void signIn("google")}
              />
            ) : (
              <Text style={{ ...typography.caption, color: colors.muted }}>
                Google sign-in is currently unavailable in the app.
              </Text>
            )}
          </View>
          <Action
            label="Forgot password?"
            variant="quiet"
            onPress={() => website("/forgot-password/")}
          />
          <Action
            label="Create an account on the website"
            variant="quiet"
            onPress={() => website("/join/")}
          />
        </>
      )}
    </ScrollView>
  );
}
