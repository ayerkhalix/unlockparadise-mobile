import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from "react";
import { router, useLocalSearchParams } from "expo-router";
import {
  Keyboard,
  Pressable,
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
import { nativeGoogleEnabled } from "@/lib/auth/actions";
import { api } from "@/lib/query/provider";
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

export function SignUpEmailScreen() {
  const { plan } = useLocalSearchParams<{ plan?: string }>();
  const { typography } = useAppTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [terms, setTerms] = useState(false);
  const [policy, setPolicy] = useState<WebsiteDocumentPath>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmationAddress, setConfirmationAddress] = useState<string>();
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmationInput = useRef<ComponentRef<typeof TextInput>>(null);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace("/sign-up");
  }

  function openPolicy(path: WebsiteDocumentPath) {
    Keyboard.dismiss();
    setPolicy(path);
  }

  async function createAccount() {
    if (pending.current || confirmationAddress) return;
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
    setBusy(true);
    setMessage("");
    Keyboard.dismiss();
    try {
      await api.registerEmail(acknowledgement, form.data, request.signal);
      if (request.signal.aborted) return;
      setPassword("");
      setConfirmation("");
      setConfirmationAddress(form.data.email);
    } catch (error) {
      if (request.signal.aborted) return;
      const status = error instanceof ApiError ? error.status : 0;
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
      if (!request.signal.aborted) setBusy(false);
    }
  }

  return (
    <PhotoAccountForm onBack={goBack} compact>
      <EditorialTitle
        size="display"
        accessibilityRole="header"
        color={colors.text}
      >
        {confirmationAddress
          ? "Check your email"
          : plan
            ? "Create your Explorer+ account"
            : "Create your Explorer account"}
      </EditorialTitle>
      {confirmationAddress ? (
        <>
          <Text
            selectable
            accessibilityLiveRegion="polite"
            style={{ ...typography.body, color: colors.muted }}
          >
            Open the confirmation link for{" "}
            <Text style={{ ...typography.label, color: colors.text }}>
              {confirmationAddress}
            </Text>
            . Then come back and sign in.
          </Text>
          <Action
            label="Go to sign in"
            tone="photo"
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
            hint="Use at least 12 characters."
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
              accessibilityState={{ checked: terms, disabled: busy }}
              disabled={busy}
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
          {!!message && (
            <Text
              accessibilityRole="alert"
              style={{ ...typography.body, color: colors.danger }}
            >
              {message}
            </Text>
          )}
          <Action
            label={
              plan ? "Create Explorer+ account" : "Create Explorer account"
            }
            disabled={!terms}
            tone="photo"
            busy={busy}
            onPress={() => void createAccount()}
          />
          <SignInProviders
            overPhoto
            disabled={busy || !terms}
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
      {policy && (
        <WebsiteDocumentModal
          path={policy}
          onClose={() => setPolicy(undefined)}
        />
      )}
    </PhotoAccountForm>
  );
}
