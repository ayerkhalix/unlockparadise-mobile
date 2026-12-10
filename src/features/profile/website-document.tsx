import { useRef, useState, type ComponentRef } from "react";
import { useInputReveal } from "@/lib/use-input-reveal";
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { Image } from "expo-image";
import { fetch } from "expo/fetch";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { EditorialTitle } from "@/components/editorial-title";
import { RoundAction } from "@/components/round-action";
import { config } from "@/lib/api/config";
import {
  isWebsiteDocument,
  readWebsiteDocument,
  websiteDocuments,
  type PublicDocument,
  type WebsiteDocumentPath,
} from "@/lib/website-content";
import snapshots from "@/lib/website-content.snapshot.json";
import { radius, spacing, useAppTheme } from "@/theme";
import { ContactSupportForm } from "./contact-support-form";

export { isWebsiteDocument, type WebsiteDocumentPath };

type Copy = Extract<
  PublicDocument["blocks"][number],
  { content: unknown }
>["content"];

function contentLink(value: string) {
  if (value.startsWith("#")) return;
  try {
    const url = new URL(value, config.apiBaseUrl);
    if (url.username || url.password) return;
    if (
      url.origin === config.apiBaseUrl ||
      url.protocol === "mailto:" ||
      url.protocol === "tel:" ||
      url.origin === "https://www.facebook.com"
    )
      return url;
  } catch {
    // Treat unsupported or malformed URLs as ordinary text.
  }
}

export function useWebsitePage(path: WebsiteDocumentPath): PublicDocument {
  const document = useQuery({
    queryKey: ["public", "website-document", config.apiBaseUrl, path],
    // The public site does not expose cross-origin HTML to the web preview.
    enabled: Platform.OS !== "web",
    staleTime: 15 * 60 * 1000,
    retry: false,
    queryFn: async ({ signal }) => {
      const response = await fetch(new URL(path, config.apiBaseUrl).href, {
        signal,
        credentials: "omit",
        redirect: "error",
      });
      if (
        !response.ok ||
        !response.headers.get("content-type")?.includes("text/html")
      )
        throw new Error("Page content unavailable");
      return readWebsiteDocument(await response.text(), path);
    },
  });
  return document.data ?? (snapshots[path] as PublicDocument);
}

export function WebsiteDocument({
  path,
  onDocumentLink,
}: {
  path: WebsiteDocumentPath;
  onDocumentLink?: (path: WebsiteDocumentPath) => void;
}) {
  const { colors, typography } = useAppTheme();
  const page = useWebsitePage(path);
  const document = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboard = useInputReveal(document);
  function renderCopy(copy: Copy) {
    return copy.map(({ text, href, strong }, index) => {
      const url = href && contentLink(href);
      if (url) {
        const target = url.pathname.endsWith("/")
          ? url.pathname
          : url.pathname + "/";
        return (
          <Text
            key={index}
            accessibilityRole="link"
            style={{ color: colors.accent, textDecorationLine: "underline" }}
            onPress={() => {
              if (
                onDocumentLink &&
                url.origin === config.apiBaseUrl &&
                isWebsiteDocument(target)
              ) {
                onDocumentLink(target);
              } else {
                void Linking.openURL(url.href).catch(() => {});
              }
            }}
          >
            {text}
          </Text>
        );
      }
      return strong ? (
        <Text key={index} style={typography.bodyStrong}>
          {text}
        </Text>
      ) : (
        text
      );
    });
  }

  return (
    <ScrollView
      ref={document}
      {...keyboard.scrollProps}
      key={path}
      style={{ flex: 1 }}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        width: "100%",
        maxWidth: 660,
        alignSelf: "center",
        paddingHorizontal: spacing.page,
        paddingTop: spacing.lg,
        paddingBottom: spacing.xl + keyboard.keyboardOverlap,
        gap: spacing.md,
      }}
    >
      {page.updated && (
        <Text style={{ ...typography.caption, color: colors.muted }}>
          {page.updated}
        </Text>
      )}
      {page.introduction && (
        <Text
          style={{
            ...(path === "/about/" ? typography.bodyEmphasis : typography.body),
            color: colors.text,
          }}
        >
          {page.introduction}
        </Text>
      )}
      {page.blocks.map((block, index) => {
        if (block.kind === "heading") {
          return (
            <EditorialTitle
              key={index}
              accessibilityRole="header"
              size="section"
              style={{ marginTop: spacing.md }}
            >
              {block.content.map(({ text }) => text).join("")}
            </EditorialTitle>
          );
        }
        if (block.kind === "photo") {
          const source = contentLink(block.source);
          if (!source || source.origin !== config.apiBaseUrl) return null;
          return (
            <Image
              key={index}
              source={source.href}
              accessibilityLabel={block.label}
              accessible={!!block.label}
              contentFit="cover"
              style={{
                width: "100%",
                aspectRatio: index === 0 ? 1.56 : 1.35,
                borderRadius: radius.card,
                backgroundColor: colors.raised,
              }}
            />
          );
        }
        const line = (
          <Text
            key={index}
            style={{ ...typography.body, color: colors.text, flexShrink: 1 }}
          >
            {renderCopy(block.content)}
          </Text>
        );
        return block.kind === "bullet" ? (
          <View key={index} style={{ flexDirection: "row", gap: spacing.sm }}>
            <View
              style={{
                width: spacing.xs,
                height: spacing.xs,
                marginTop: spacing.md,
                borderRadius: radius.pill,
                backgroundColor: colors.accent,
              }}
            />
            {line}
          </View>
        ) : (
          line
        );
      })}
      {page.contacts && (
        <>
          <ContactSupportForm />
          <View
            style={{
              marginTop: spacing.md,
              paddingTop: spacing.lg,
              gap: spacing.md,
              borderTopWidth: 1,
              borderColor: colors.line,
            }}
          >
            <EditorialTitle size="section" accessibilityRole="header">
              Or reach us directly
            </EditorialTitle>
            {page.contacts.map(({ label, content }) => (
              <View key={label} style={{ gap: spacing.xs }}>
                <Text style={{ ...typography.labelStrong, color: colors.text }}>
                  {label}
                </Text>
                <Text style={{ ...typography.body, color: colors.muted }}>
                  {renderCopy(content)}
                </Text>
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

export function WebsiteDocumentModal({
  path,
  onClose,
}: {
  path: WebsiteDocumentPath;
  onClose: () => void;
}) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const [link, setLink] = useState<{
    entry: WebsiteDocumentPath;
    target: WebsiteDocumentPath;
  }>();
  const document = link?.entry === path ? link.target : path;
  const label = websiteDocuments[document];
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={() => {
        if (
          document === "/contact/" &&
          (Keyboard.isVisible() || TextInput.State.currentlyFocusedInput())
        ) {
          Keyboard.dismiss();
        } else {
          onClose();
        }
      }}
    >
      <SafeAreaProvider>
        <SafeAreaView
          style={{ flex: 1, backgroundColor: "rgba(7, 14, 21, 0.55)" }}
        >
          <KeyboardAvoidingView
            behavior="padding"
            style={{ flex: 1, padding: spacing.sm }}
          >
            <View
              accessibilityViewIsModal
              style={{
                width: "100%",
                maxWidth: 700,
                flex: 1,
                alignSelf: "center",
                borderRadius: radius.sheet,
                overflow: "hidden",
                backgroundColor: colors.surface,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingLeft: spacing.page,
                  paddingRight: spacing.sm,
                  paddingVertical: spacing.xs,
                  borderBottomWidth: 1,
                  borderColor: colors.line,
                }}
              >
                <EditorialTitle
                  size="section"
                  accessibilityRole="header"
                  style={{ flex: 1 }}
                >
                  {document === "/refunds/" ? snapshots[document].title : label}
                </EditorialTitle>
                <RoundAction
                  icon="close"
                  label={"Close " + label}
                  onPress={onClose}
                />
              </View>
              <WebsiteDocument
                key={document}
                path={document}
                onDocumentLink={(target) => setLink({ entry: path, target })}
              />
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}
