import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from "react";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import {
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { z } from "zod";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { ApiError } from "@/lib/api/client";
import { config } from "@/lib/api/config";
import { nativeGoogleEnabled } from "@/lib/auth/actions";
import { emailCodeDigits, emailCodeLength } from "@/lib/auth/email-code";
import {
  authStorage,
  setSessionPersistence,
  supabase,
} from "@/lib/auth/supabase";
import { api, useAccount } from "@/lib/query/provider";
import { palette, radius, spacing, useAppTheme } from "@/theme";
import { PhotoAccountForm } from "./photo-account-form";
import { SignInProviders } from "./sign-in-providers";
import {
  WebsiteDocumentModal,
  type WebsiteDocumentPath,
} from "./website-document";

const colors = palette.dark;
const registration = z
  .object({
    email: z.email("Enter a valid email address.").max(254),
    password: z.string().min(12, "Use at least 12 characters.").max(200),
    confirm_password: z.string().max(200),
    terms: z.literal(true, "Accept the Terms of Service and Privacy Policy."),
  })
  .refine((values) => values.password === values.confirm_password, {
    message: "Enter the same password in both fields.",
    path: ["confirm_password"],
  });
const acknowledgement = z.object({ message: z.string().min(1) });
const pendingSignupKey = "upd.signup.pending";
const pendingSignup = z.object({
  email: z.email().max(254),
  plan: z.string().optional(),
  sentAt: z.number(),
});
const resendDelay = 60_000;
const resumeWindow = 24 * 60 * 60 * 1000;

function codeFailure(status?: number, code?: string) {
  if (status === 429) return "Too many attempts. Wait a moment and try again.";
  if (code === "otp_expired" || status === 400 || status === 403)
    return "That code is incorrect or has expired. Check it or request a new one.";
  return "We couldn’t verify the code. Check your connection and try again.";
}

function RegistrationField({
  label,
  inputRef,
  secret = false,
  hint,
  ...input
}: TextInputProps & {
  label: string;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  secret?: boolean;
  hint?: string;
}) {
  const { typography } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ ...typography.label, color: colors.text }}>{label}</Text>
      <View style={{ justifyContent: "center" }}>
        <TextInput
          {...input}
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityHint={hint}
          secureTextEntry={secret && !visible}
          autoCapitalize="none"
          autoCorrect={false}
          underlineColorAndroid="transparent"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            ...typography.body,
            color: colors.text,
            minHeight: 50,
            paddingLeft: spacing.md,
            paddingRight: secret ? 56 : spacing.md,
            paddingVertical: spacing.sm,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: focused ? colors.accent : colors.line,
            backgroundColor: colors.surface,
          }}
        />
        {secret && (
          <View style={{ position: "absolute", right: spacing.xs }}>
            <RoundAction
              icon={visible ? "eyeOff" : "eye"}
              label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
              color={colors.text}
              onPress={() => setVisible((current) => !current)}
            />
          </View>
        )}
      </View>
      {hint && (
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {hint}
        </Text>
      )}
    </View>
  );
}

function EmailCodeField({
  code,
  onChange,
  disabled,
  onSubmit,
}: {
  code: string;
  onChange: (value: string) => void;
  disabled: boolean;
  onSubmit: () => void;
}) {
  const { typography } = useAppTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const width = useRef(0);
  const [focused, setFocused] = useState(false);
  const [cursor, setCursor] = useState(0);
  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={{ ...typography.label, color: colors.text }}>
        Verification code
      </Text>
      <View style={{ flexDirection: "row", gap: spacing.xs }}>
        {Array.from({ length: emailCodeLength }, (_, i) => {
          const active = focused && cursor === i;
          return (
            <View
              key={i}
              accessible={false}
              importantForAccessibility="no-hide-descendants"
              accessibilityElementsHidden
              style={{
                flex: 1,
                minHeight: 50,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 10,
                backgroundColor: active ? colors.raised : colors.surface,
                borderWidth: active ? 2 : 1,
                borderColor: active ? colors.accent : colors.line,
              }}
            >
              <Text
                maxFontSizeMultiplier={1.5}
                style={{ ...typography.section, color: colors.text }}
              >
                {code[i]}
              </Text>
            </View>
          );
        })}
        {/* A single native target keeps paste, AutoFill and Backspace intact. */}
        <TextInput
          ref={input}
          accessibilityLabel={`Verification code, ${emailCodeLength} digits`}
          autoComplete="one-time-code"
          importantForAutofill="yes"
          autoFocus
          autoCorrect={false}
          keyboardType="number-pad"
          returnKeyType="done"
          editable={!disabled}
          caretHidden
          underlineColorAndroid="transparent"
          selectionColor="transparent"
          style={[StyleSheet.absoluteFill, { color: "transparent" }]}
          value={code}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onLayout={(event) => (width.current = event.nativeEvent.layout.width)}
          onSelectionChange={(event) =>
            setCursor(event.nativeEvent.selection.start)
          }
          onPress={({ nativeEvent }) => {
            if (!width.current || disabled) return;
            const index = Math.floor(
              (nativeEvent.locationX / width.current) * emailCodeLength,
            );
            const start = Math.max(0, Math.min(index, code.length));
            input.current?.setSelection(
              start,
              Math.min(start + 1, code.length),
            );
          }}
          onChangeText={(raw) => onChange(emailCodeDigits(raw, code, cursor))}
          onSubmitEditing={onSubmit}
        />
      </View>
    </View>
  );
}

export function SignUpEmailScreen() {
  const { plan } = useLocalSearchParams<{ plan?: string }>();
  const navigation = useNavigation();
  const { identity, restoring } = useAccount();
  const { typography } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [terms, setTerms] = useState(false);
  const [policy, setPolicy] = useState<WebsiteDocumentPath>();
  const [busy, setBusy] = useState<"create" | "verify" | "resend" | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [message, setMessage] = useState("");
  const [challenge, setChallenge] = useState<z.infer<typeof pendingSignup>>();
  const [code, setCode] = useState("");
  const [resendReady, setResendReady] = useState(false);
  const [notice, setNotice] = useState("");
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationInput = useRef<ComponentRef<typeof TextInput>>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => {
    let active = true;
    void authStorage
      .getItem(pendingSignupKey)
      .then((saved) => {
        if (!active || !saved) return;
        const result = pendingSignup.safeParse(JSON.parse(saved));
        if (
          result.success &&
          result.data.sentAt > Date.now() - resumeWindow &&
          result.data.plan === plan
        ) {
          setEmail(result.data.email);
          setChallenge(result.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
      pending.current?.abort();
    };
  }, [plan]);

  const sentAt = challenge?.sentAt;
  useEffect(() => {
    if (sentAt === undefined) return;
    const timer = setTimeout(
      () => setResendReady(true),
      Math.max(0, sentAt + resendDelay - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [sentAt]);

  function recordChallenge(next: z.infer<typeof pendingSignup>) {
    setResendReady(false);
    setChallenge(next);
    void authStorage
      .setItem(pendingSignupKey, JSON.stringify(next))
      .catch(() => {});
  }

  function editEmail() {
    if (pending.current) return;
    setChallenge(undefined);
    setCode("");
    setMessage("");
    setNotice("");
    void authStorage.removeItem(pendingSignupKey).catch(() => {});
  }

  function finish() {
    if (!navigation.isFocused()) return;
    if (plan)
      router.dismissTo({ pathname: "/membership-checkout", params: { plan } });
    else router.dismissTo("/");
  }

  function goBack() {
    if (pending.current) return;
    if (router.canGoBack()) router.back();
    else router.replace("/sign-up");
  }

  function openPolicy(path: WebsiteDocumentPath) {
    Keyboard.dismiss();
    setPolicy(path);
  }

  async function createAccount() {
    if (pending.current || challenge || !hydrated || restoring || identity)
      return;
    const form = registration.safeParse({
      email: email.trim(),
      password,
      confirm_password: confirmation,
      terms,
    });
    if (!form.success) {
      setMessage(form.error.issues[0].message);
      return;
    }
    const request = new AbortController();
    pending.current = request;
    setBusy("create");
    setMessage("");
    Keyboard.dismiss();
    try {
      await api.registerEmail(acknowledgement, form.data, request.signal);
      if (request.signal.aborted) return;
      setPassword("");
      setConfirmation("");
      recordChallenge({ email: form.data.email, plan, sentAt: Date.now() });
    } catch (error) {
      if (request.signal.aborted) return;
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 422) {
        setPassword("");
        setConfirmation("");
        setMessage(
          "Choose a stronger, unique password. Your password manager can suggest one.",
        );
        return;
      }
      setMessage(
        status === 429
          ? "Too many attempts. Wait a moment and try again."
          : status === 503
            ? "Confirmation emails are temporarily unavailable. Try again later."
            : status === 400
              ? "Check your details or sign in if you already have an account."
              : "Registration couldn’t finish. Try again.",
      );
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(null);
    }
  }

  async function confirmEmail(action: "verify" | "resend") {
    if (!challenge || !supabase || pending.current || restoring || identity)
      return;
    if (action === "verify" && code.length !== emailCodeLength) return;
    if (action === "resend" && !resendReady) return;
    const request = new AbortController();
    pending.current = request;
    setBusy(action);
    setMessage("");
    setNotice("");
    Keyboard.dismiss();
    try {
      if (action === "resend") {
        const { error } = await supabase.auth.resend({
          type: "signup",
          email: challenge.email,
          options: {
            emailRedirectTo: new URL("/auth/confirm/", config.apiBaseUrl).href,
          },
        });
        if (request.signal.aborted) return;
        if (error) {
          setMessage(
            error.status === 429 || error.code === "over_email_send_rate_limit"
              ? "Wait a moment before requesting another code."
              : "We couldn’t send another code. Try again in a moment.",
          );
          return;
        }
        setCode("");
        setNotice("We sent a new code. Use the latest email.");
        recordChallenge({ ...challenge, sentAt: Date.now() });
        return;
      }
      await setSessionPersistence(true);
      if (request.signal.aborted) return;
      const { data, error } = await supabase.auth.verifyOtp({
        email: challenge.email,
        token: code,
        type: "email",
      });
      if (error || !data.session) {
        if (!request.signal.aborted)
          setMessage(codeFailure(error?.status, error?.code));
        return;
      }
      void authStorage.removeItem(pendingSignupKey).catch(() => {});
      if (!request.signal.aborted) finish();
    } catch {
      if (!request.signal.aborted)
        setMessage(
          action === "verify"
            ? codeFailure()
            : "We couldn’t send another code. Try again in a moment.",
        );
    } finally {
      pending.current = null;
      if (!request.signal.aborted) setBusy(null);
    }
  }

  return (
    <PhotoAccountForm onBack={goBack} compact>
      <EditorialTitle
        size="display"
        accessibilityRole="header"
        color={colors.text}
      >
        {challenge
          ? "Verify your email"
          : plan
            ? "Create your Explorer+ account"
            : "Create your Explorer account"}
      </EditorialTitle>
      {identity ? (
        <Action label="Continue" tone="photo" onPress={finish} />
      ) : challenge ? (
        <>
          <Text selectable style={{ ...typography.body, color: colors.muted }}>
            Enter the {emailCodeLength}-digit code sent to{" "}
            <Text style={{ ...typography.bodyStrong, color: colors.text }}>
              {challenge.email}
            </Text>
            .
          </Text>
          <EmailCodeField
            code={code}
            onChange={(value) => {
              setCode(value);
              setMessage("");
            }}
            disabled={!!busy}
            onSubmit={() => void confirmEmail("verify")}
          />
          {!!notice && (
            <Text
              accessibilityLiveRegion="polite"
              style={{ ...typography.body, color: colors.muted }}
            >
              {notice}
            </Text>
          )}
          <Action
            label="Verify email"
            tone="photo"
            disabled={
              restoring || code.length !== emailCodeLength || busy === "resend"
            }
            busy={busy === "verify"}
            onPress={() => void confirmEmail("verify")}
          />
          <Action
            label="Resend code"
            variant="quiet"
            tone="photo"
            disabled={restoring || !resendReady || busy === "verify"}
            busy={busy === "resend"}
            onPress={() => void confirmEmail("resend")}
          />
          <Action
            label="Change email"
            variant="quiet"
            tone="photo"
            disabled={!!busy}
            onPress={editEmail}
          />
          <Action
            label="Go to sign in"
            variant="quiet"
            tone="photo"
            disabled={!!busy}
            onPress={() =>
              router.dismissTo({ pathname: "/sign-in-email", params: { plan } })
            }
          />
        </>
      ) : (
        <>
          {!!plan && (
            <Text style={{ ...typography.body, color: colors.muted }}>
              Verify your account to continue with your selected Explorer+ pass.
            </Text>
          )}
          <RegistrationField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            maxLength={254}
            editable={!busy}
            onSubmitEditing={() => passwordInput.current?.focus()}
          />
          <RegistrationField
            label="Password"
            value={password}
            onChangeText={setPassword}
            inputRef={passwordInput}
            autoComplete="new-password"
            returnKeyType="next"
            maxLength={200}
            editable={!busy}
            secret
            hint="Use at least 12 characters and choose a unique password."
            onSubmitEditing={() => confirmationInput.current?.focus()}
          />
          <RegistrationField
            label="Confirm password"
            value={confirmation}
            onChangeText={setConfirmation}
            inputRef={confirmationInput}
            autoComplete="new-password"
            returnKeyType="done"
            maxLength={200}
            editable={!busy}
            secret
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.xs,
            }}
          >
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel="I agree to the Terms of Service and Privacy Policy"
              accessibilityState={{ checked: terms, disabled: !!busy }}
              disabled={!!busy}
              onPress={() => setTerms((current) => !current)}
              style={{ minWidth: 44, minHeight: 48, justifyContent: "center" }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderWidth: 1,
                  borderRadius: 6,
                  borderColor: terms ? colors.action : colors.muted,
                  backgroundColor: terms ? colors.action : colors.surface,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {terms && (
                  <Icon name="check" size={16} color={colors.onAction} />
                )}
              </View>
            </Pressable>
            <View
              style={{
                flex: 1,
                flexDirection: "row",
                flexWrap: "wrap",
                columnGap: 4,
                alignItems: "center",
              }}
            >
              <Text style={{ ...typography.label, color: colors.text }}>
                I agree to the
              </Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Terms of Service"
                onPress={() => openPolicy("/terms/")}
                hitSlop={{ top: 3, bottom: 3 }}
                style={{ minHeight: 24, justifyContent: "center" }}
              >
                <Text
                  style={{
                    ...typography.label,
                    color: colors.action,
                    textDecorationLine: "underline",
                  }}
                >
                  Terms of Service
                </Text>
              </Pressable>
              <Text style={{ ...typography.label, color: colors.text }}>
                and
              </Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Privacy Policy"
                onPress={() => openPolicy("/privacy-policy/")}
                hitSlop={{ top: 3, bottom: 3 }}
                style={{ minHeight: 24, justifyContent: "center" }}
              >
                <Text
                  style={{
                    ...typography.label,
                    color: colors.action,
                    textDecorationLine: "underline",
                  }}
                >
                  Privacy Policy
                </Text>
              </Pressable>
            </View>
          </View>
          <Action
            label={
              plan ? "Create Explorer+ account" : "Create Explorer account"
            }
            disabled={!terms || !hydrated || restoring}
            tone="photo"
            busy={busy === "create"}
            onPress={() => void createAccount()}
          />
          <SignInProviders
            overPhoto
            disabled={!!busy || !terms || !hydrated || restoring}
            onApple={() =>
              router.replace({
                pathname: "/sign-in-email",
                params: { provider: "apple", plan },
              })
            }
            onGoogle={
              nativeGoogleEnabled
                ? () =>
                    router.replace({
                      pathname: "/sign-in-email",
                      params: { provider: "google", plan },
                    })
                : undefined
            }
          />
        </>
      )}
      {!!message && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.body, color: colors.danger }}
        >
          {message}
        </Text>
      )}
      {policy && (
        <WebsiteDocumentModal
          path={policy}
          onClose={() => setPolicy(undefined)}
        />
      )}
    </PhotoAccountForm>
  );
}
