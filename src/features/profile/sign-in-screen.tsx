import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  Platform,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
  useNavigation,
} from "expo-router";
import { z } from "zod";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import {
  nativeGoogleEnabled,
  openAccountWebsite,
  signInWithGoogle,
  signInWithApple,
} from "@/lib/auth/actions";
import { setSessionPersistence, supabase } from "@/lib/auth/supabase";
import { SignInProviders } from "./sign-in-providers";
import { PhotoAccountForm } from "./photo-account-form";
import { useAccount } from "@/lib/query/provider";
import { palette, radius, spacing, useAppTheme } from "@/theme";

const emailAddress = z.email().max(254);

export function SignInScreen() {
  const { typography } = useAppTheme();
  const colors = palette.dark;
  const { identity, restoring } = useAccount();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const { provider, plan } = useLocalSearchParams<{
    provider?: string;
    plan?: string;
  }>();
  const providerStarted = useRef(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState<"email" | "google" | "apple" | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [message, setMessage] = useState("");
  const [focusedField, setFocusedField] = useState<"email" | "password">();
  const finish = (signedIn = false) => {
    if (navigation.isFocused()) {
      if (signedIn && plan)
        router.dismissTo({
          pathname: "/membership-checkout",
          params: { plan },
        });
      else if (router.canGoBack()) router.back();
      else router.replace("/profile");
    }
  };
  async function signIn(method: "email" | "google" | "apple") {
    if (pending.current || restoring || identity || !supabase) return;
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
      if (method === "apple") {
        try {
          await signInWithApple(remember);
          finish(true);
        } catch (error) {
          if ((error as { code?: string })?.code !== "ERR_REQUEST_CANCELED")
            setMessage(
              "Apple sign-in couldn’t finish. Try again or sign in with email.",
            );
        }
        return;
      }
      if (method === "google") {
        const result = await signInWithGoogle(remember);
        if (result === "signed-in") finish(true);
        else if (result !== "cancelled")
          setMessage(
            "Google sign-in couldn’t finish. Try again or sign in with email.",
          );
        return;
      }
      await setSessionPersistence(remember);
      const result = await supabase.auth.signInWithPassword({
        email: address,
        password,
      });
      if (!result.error && result.data.session) finish(true);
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
      setMessage("Sign-in couldn’t finish. Try again.");
    } finally {
      pending.current = false;
      setBusy(null);
    }
  }
  useEffect(() => {
    if (
      (provider !== "google" && provider !== "apple") ||
      providerStarted.current ||
      !focused ||
      restoring ||
      identity ||
      (provider === "google"
        ? !nativeGoogleEnabled
        : Platform.OS !== "ios" ||
          process.env.EXPO_PUBLIC_APPLE_SIGN_IN !== "true")
    )
      return;
    providerStarted.current = true;
    void signIn(provider);
  });
  function website(path: "/forgot-password/" | "/login/") {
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
    <PhotoAccountForm onBack={() => finish()}>
      <EditorialTitle
        size="display"
        accessibilityRole="header"
        color={colors.text}
      >
        Sign in
      </EditorialTitle>
      {Platform.OS === "web" ? (
        <>
          <Text style={{ ...typography.body, color: colors.muted }}>
            Use the Unlock Paradise website to access your account.
          </Text>
          <Action
            label="Sign in on the website"
            tone="photo"
            onPress={() => website("/login/")}
          />
          <Action
            label="Forgot password?"
            variant="quiet"
            tone="photo"
            onPress={() => website("/forgot-password/")}
          />
          <Action
            label="Sign up"
            variant="secondary"
            tone="photo"
            onPress={() => router.push("/sign-up")}
          />
          {!!message && (
            <Text accessibilityRole="alert" style={{ color: colors.danger }}>
              {message}
            </Text>
          )}
        </>
      ) : identity ? (
        <Action label="Continue" tone="photo" onPress={() => finish()} />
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
              autoComplete="username"
              importantForAutofill="yes"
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
            <View style={{ justifyContent: "center" }}>
              <TextInput
                ref={passwordInput}
                accessibilityLabel="Password"
                value={password}
                onChangeText={setPassword}
                autoComplete="current-password"
                importantForAutofill="yes"
                secureTextEntry={!showPassword}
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
                  { paddingRight: 56 },
                  focusedField === "password" && { borderColor: colors.accent },
                ]}
              />
              <View style={{ position: "absolute", right: spacing.xs }}>
                <RoundAction
                  icon={showPassword ? "eyeOff" : "eye"}
                  label={showPassword ? "Hide password" : "Show password"}
                  color={colors.text}
                  onPress={() => setShowPassword((visible) => !visible)}
                />
              </View>
            </View>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: spacing.sm,
            }}
          >
            <Text style={{ ...typography.label, color: colors.text, flex: 1 }}>
              Keep me signed in
            </Text>
            <Switch
              accessibilityLabel="Keep me signed in"
              value={remember}
              trackColor={{ false: colors.line, true: colors.accent }}
              thumbColor={Platform.OS === "android" ? colors.text : undefined}
              onValueChange={setRemember}
              disabled={!!busy}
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
              label="Sign in"
              tone="photo"
              busy={restoring || busy !== null}
              onPress={() => void signIn("email")}
            />
          ) : (
            <Text style={{ ...typography.body, color: colors.muted }}>
              Sign-in is unavailable in this build.
            </Text>
          )}
          <SignInProviders
            overPhoto
            onGoogle={
              nativeGoogleEnabled && supabase
                ? () => void signIn("google")
                : undefined
            }
            onApple={supabase ? () => void signIn("apple") : undefined}
            googleBusy={busy === "google"}
            disabled={restoring || busy !== null}
          />
          <Action
            label="Forgot password?"
            variant="quiet"
            tone="photo"
            onPress={() => website("/forgot-password/")}
          />
          <Action
            label="Sign up"
            variant="quiet"
            tone="photo"
            onPress={() => router.push("/sign-up")}
          />
        </>
      )}
    </PhotoAccountForm>
  );
}
