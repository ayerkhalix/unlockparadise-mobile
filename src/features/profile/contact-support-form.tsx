import { useRef, useState } from "react";
import { Keyboard, Pressable, Text, TextInput, View } from "react-native";
import { z } from "zod";
import { Action } from "@/components/action";
import { ApiError } from "@/lib/api/client";
import { api } from "@/lib/query/provider";
import { radius, spacing, useAppTheme } from "@/theme";

const topics = ["Inquiry", "Partnership Proposal", "Other"] as const;
const formSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email: z
    .string()
    .trim()
    .pipe(z.email({ error: "Enter a valid email address." })),
  message: z.string().trim().min(1, "Enter a message.").max(10000),
  topic: z.enum(topics).optional(),
});

export function ContactSupportForm() {
  const { colors, typography } = useAppTheme();
  const [fields, setFields] = useState({ name: "", email: "", message: "" });
  const [topic, setTopic] = useState<(typeof topics)[number]>();
  const [error, setError] = useState("");
  const [received, setReceived] = useState("");
  const [sending, setSending] = useState(false);
  const pending = useRef(false);
  const input = {
    ...typography.body,
    color: colors.text,
    minHeight: 48,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  };
  const fieldLabel = { ...typography.labelStrong, color: colors.text };

  async function send() {
    if (pending.current) return;
    const result = formSchema.safeParse({ ...fields, topic });
    setReceived("");
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }

    pending.current = true;
    setSending(true);
    setError("");
    Keyboard.dismiss();
    try {
      const response = await api.sendSupportMessage(
        z.object({ message: z.string().min(1) }),
        result.data,
      );
      setReceived(response.message);
      setFields({ name: "", email: "", message: "" });
      setTopic(undefined);
    } catch (failure) {
      setError(
        failure instanceof ApiError && failure.status === 429
          ? "You’ve reached the message limit. Try again later or email support."
          : "Your message couldn’t be sent. Try again or use the email address below.",
      );
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <View style={{ gap: spacing.md, paddingTop: spacing.xs }}>
      <View style={{ gap: spacing.xs }}>
        <Text style={fieldLabel}>Name</Text>
        <TextInput
          accessibilityLabel="Name"
          autoComplete="name"
          maxLength={100}
          editable={!sending}
          value={fields.name}
          onChangeText={(name) =>
            setFields((previous) => ({ ...previous, name }))
          }
          style={input}
        />
      </View>
      <View style={{ gap: spacing.xs }}>
        <Text style={fieldLabel}>Email</Text>
        <TextInput
          accessibilityLabel="Email"
          autoComplete="email"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={254}
          editable={!sending}
          value={fields.email}
          onChangeText={(email) =>
            setFields((previous) => ({ ...previous, email }))
          }
          style={input}
        />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Text style={fieldLabel}>Reason for messaging</Text>
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}
        >
          {topics.map((option) => {
            const selected = option === topic;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                disabled={sending}
                onPress={() => setTopic(selected ? undefined : option)}
                style={({ pressed }) => ({
                  minHeight: 48,
                  maxWidth: "100%",
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  justifyContent: "center",
                  borderRadius: radius.pill,
                  borderWidth: 1,
                  borderColor: selected ? colors.accent : colors.line,
                  backgroundColor:
                    selected || pressed ? colors.raised : colors.surface,
                })}
              >
                <Text
                  style={{
                    ...typography.label,
                    color: selected ? colors.accent : colors.text,
                  }}
                >
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={{ gap: spacing.xs }}>
        <Text style={fieldLabel}>Message</Text>
        <TextInput
          accessibilityLabel="Message"
          multiline
          maxLength={10000}
          editable={!sending}
          value={fields.message}
          onChangeText={(message) =>
            setFields((previous) => ({ ...previous, message }))
          }
          style={[input, { minHeight: 112, textAlignVertical: "top" }]}
        />
      </View>
      {(error || received) && (
        <Text
          accessibilityRole={error ? "alert" : undefined}
          accessibilityLiveRegion="polite"
          style={{
            ...typography.body,
            color: error ? colors.danger : colors.accent,
          }}
        >
          {error || received}
        </Text>
      )}
      <Action label="Send message" onPress={send} busy={sending} />
    </View>
  );
}
