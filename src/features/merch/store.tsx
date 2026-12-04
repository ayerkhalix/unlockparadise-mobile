import { useEffect, useState } from "react";
import { Image } from "expo-image";
import {
  Modal,
  PixelRatio,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Stack, router, useLocalSearchParams, type Href } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Action } from "@/components/action";
import { EditorialTitle } from "@/components/editorial-title";
import { PublicPhoto } from "@/components/public-photo";
import { StatusPanel } from "@/components/status-panel";
import {
  GalleryViewer,
  galleryBackdrop,
} from "@/features/places/gallery-viewer";
import { WebsiteAction } from "@/features/profile/website-action";
import { radius, spacing, useAppTheme } from "@/theme";
import { photoCrop, publicImageUrl } from "@/lib/media/public-image";
import { config } from "@/lib/api/config";
import { merchPrice, useMerchCatalog, type MerchProduct } from "./catalog";

function Price({ product, amount }: { product: MerchProduct; amount: number }) {
  const { colors, typography } = useAppTheme();
  const original = (product.compareAtCentavos ?? 0) / 100;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "baseline",
        flexWrap: "wrap",
        gap: spacing.sm,
      }}
    >
      <Text style={{ ...typography.labelStrong, color: colors.accent }}>
        {merchPrice(amount)}
      </Text>
      {original > amount && (
        <Text
          accessibilityLabel={"Original price " + merchPrice(original)}
          style={{
            ...typography.caption,
            color: colors.muted,
            textDecorationLine: "line-through",
          }}
        >
          {merchPrice(original)}
        </Text>
      )}
    </View>
  );
}

export function MerchCollection() {
  const catalog = useMerchCatalog();
  const { width, fontScale } = useWindowDimensions();
  const { colors, typography } = useAppTheme();
  const { bottom } = useSafeAreaInsets();
  const frame = Math.min(width, 920);
  const columns = fontScale >= 1.45 || width < 350 ? 1 : width >= 720 ? 3 : 2;
  const columnWidth =
    (frame - spacing.page * 2 - (columns - 1) * spacing.md) / columns;
  const collections = new Map<
    string,
    { title: string; tagline: string; data: MerchProduct[][] }
  >();
  for (const product of catalog.data?.data ?? []) {
    const title = product.collection || "Unlock Paradise Collection";
    const group = collections.get(title) ?? {
      title,
      tagline: product.collectionTagline || "",
      data: [],
    };
    const last = group.data.at(-1);
    if (last && last.length < columns) last.push(product);
    else group.data.push([product]);
    collections.set(title, group);
  }
  return (
    <SectionList
      sections={[...collections.values()]}
      keyExtractor={(row) => String(row[0].id)}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{
        width: "100%",
        maxWidth: 920,
        alignSelf: "center",
        padding: spacing.page,
        paddingBottom: bottom + spacing.page,
      }}
      onRefresh={() => void catalog.refetch()}
      refreshing={catalog.isRefetching}
      ListHeaderComponent={
        <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
          <EditorialTitle accessibilityRole="header" size="title">
            Keep Palawan close.
          </EditorialTitle>
          <Text style={{ ...typography.body, color: colors.muted }}>
            Online ordering opens soon.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <StatusPanel
          inset={false}
          title={
            catalog.isPending
              ? "Loading merchandise…"
              : catalog.isError
                ? "Merchandise is unavailable"
                : "The collection is empty"
          }
          loading={catalog.isPending && !catalog.isPaused}
          onRetry={
            catalog.isError || catalog.isPaused
              ? () => void catalog.refetch()
              : undefined
          }
        />
      }
      ListFooterComponent={
        <View style={{ marginTop: spacing.md }}>
          <WebsiteAction
            label="Open shopping bag on website"
            destination="/merch/cart/"
          />
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View
          style={{
            marginTop: spacing.sm,
            marginBottom: spacing.md,
            gap: spacing.xs,
          }}
        >
          <EditorialTitle accessibilityRole="header" size="section">
            {section.title}
          </EditorialTitle>
          {!!section.tagline && (
            <Text style={{ ...typography.caption, color: colors.muted }}>
              {section.tagline}
            </Text>
          )}
        </View>
      )}
      renderItem={({ item }) => (
        <View
          style={{
            flexDirection: "row",
            gap: spacing.md,
            marginBottom: spacing.md,
          }}
        >
          {item.map((product) => (
            <Pressable
              key={product.id}
              accessibilityRole="link"
              accessibilityLabel={`${product.name}, ${merchPrice(product.price)}`}
              onPress={() =>
                router.push(`/merch-product/${product.slug}` as Href)
              }
              style={({ pressed }) => ({
                width: columnWidth,
                overflow: "hidden",
                opacity: pressed ? 0.78 : 1,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.surface,
                borderRadius: radius.card,
              })}
            >
              <PublicPhoto
                {...photoCrop(product.displayImage)}
                label={product.imageAlts?.[0] || product.name}
                width={columnWidth}
                aspectRatio={1}
              />
              <View style={{ padding: spacing.md, gap: spacing.xs }}>
                <Text style={{ ...typography.caption, color: colors.muted }}>
                  {[product.category, product.color]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
                <EditorialTitle size="card">{product.name}</EditorialTitle>
                {!!product.descriptor && (
                  <Text style={{ ...typography.caption, color: colors.muted }}>
                    {product.descriptor}
                  </Text>
                )}
                <Price product={product} amount={product.price} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
    />
  );
}

export function MerchDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const catalog = useMerchCatalog();
  const product = catalog.data?.data.find((item) => item.slug === slug);
  const { width, height } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const { colors, typography } = useAppTheme();
  const [selection, select] = useState("");
  const [index, setIndex] = useState(0);
  const [gallery, setGallery] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const images = product?.images;
  useEffect(() => {
    const urls = (images ?? []).flatMap(
      (source) =>
        publicImageUrl(
          source,
          config.apiBaseUrl,
          width * 1.5,
          PixelRatio.get(),
        ) ?? [],
    );
    if (
      urls.length &&
      !urls.some((url) => new URL(url).pathname.startsWith("/api/previews/"))
    )
      void Image.prefetch(urls, { cachePolicy: "memory-disk" }).catch(() => {});
  }, [images, width]);
  if (!product) {
    return (
      <StatusPanel
        title={catalog.isPending ? "Loading product…" : "Product unavailable"}
        loading={catalog.isPending && !catalog.isPaused}
        onRetry={
          catalog.isError || catalog.isPaused
            ? () => void catalog.refetch()
            : undefined
        }
      />
    );
  }
  const frame = Math.min(width, 680) - 2 * spacing.page;
  const photos = product.images.map((source, index) => ({
    ...photoCrop(source),
    alt: product.imageAlts?.[index],
  }));
  const page = Math.min(index, Math.max(photos.length - 1, 0));
  const size =
    selection || (product.sizes.length === 1 ? product.sizes[0] : "");
  const selected = product.variants?.find((variant) => variant.label === size);
  const amount = selected ? selected.price_centavos / 100 : product.price;
  const details = Object.entries(product.details).filter(([, value]) =>
    value.trim(),
  );
  const body = { ...typography.body, color: colors.muted };
  return (
    <>
      <Stack.Screen options={{ title: "Product details" }} />
      <ScrollView
        contentContainerStyle={{
          width: "100%",
          maxWidth: 680,
          alignSelf: "center",
          padding: spacing.page,
          paddingBottom: bottom + spacing.lg,
          gap: spacing.lg,
        }}
      >
        <View style={{ gap: spacing.sm }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open product photos"
            onPress={() => setGallery(true)}
            disabled={!photos.length}
            style={{ borderRadius: radius.card, overflow: "hidden" }}
          >
            <PublicPhoto
              {...photos[page]}
              width={frame}
              label={product.imageAlts?.[page] || product.name}
              aspectRatio={1}
              priority="high"
            />
          </Pressable>
          {photos.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.sm }}
            >
              {photos.map((photo, index) => (
                <Pressable
                  key={photo.source}
                  accessibilityRole="button"
                  accessibilityLabel={
                    product.imageAlts?.[index] || `Photo ${index + 1}`
                  }
                  accessibilityState={{ selected: page === index }}
                  onPress={() => setIndex(index)}
                  style={{
                    borderRadius: radius.control,
                    overflow: "hidden",
                    borderWidth: 2,
                    borderColor: page === index ? colors.accent : colors.line,
                  }}
                >
                  <PublicPhoto
                    {...photo}
                    width={58}
                    aspectRatio={1}
                    label=""
                    priority="low"
                  />
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
        <View style={{ gap: spacing.sm }}>
          <Text style={{ ...typography.caption, color: colors.muted }}>
            {[product.category, product.color].filter(Boolean).join(" · ")}
          </Text>
          <EditorialTitle accessibilityRole="header" size="title">
            {product.name}
          </EditorialTitle>
          <Price product={product} amount={amount} />
          {!!product.shortDescription && (
            <Text style={body}>{product.shortDescription}</Text>
          )}
        </View>
        {!!product.sizes.length && (
          <View style={{ gap: spacing.sm }}>
            <EditorialTitle size="card">Sizes</EditorialTitle>
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: spacing.sm,
              }}
            >
              {product.sizes.map((label) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: size === label }}
                  onPress={() => select(label)}
                  style={{
                    minHeight: 44,
                    minWidth: 48,
                    justifyContent: "center",
                    alignItems: "center",
                    borderRadius: radius.control,
                    borderWidth: 1,
                    borderColor: size === label ? colors.accent : colors.line,
                    backgroundColor:
                      size === label ? colors.raised : colors.surface,
                    paddingHorizontal: spacing.md,
                  }}
                >
                  <Text
                    style={{ ...typography.labelStrong, color: colors.text }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
            {(selected?.stock === 0 || !product.inStock) && (
              <Text style={body}>Currently unavailable</Text>
            )}
            {!!product.sizeGuide?.length && (
              <Action
                variant="quiet"
                label={showGuide ? "Hide size guide" : "View size guide"}
                onPress={() => setShowGuide(!showGuide)}
              />
            )}
            {showGuide &&
              product.sizeGuide?.map((measurement) => (
                <View
                  key={measurement.size}
                  style={{
                    padding: spacing.md,
                    backgroundColor: colors.raised,
                    borderRadius: radius.control,
                    gap: spacing.xs,
                  }}
                >
                  <Text
                    style={{ ...typography.labelStrong, color: colors.text }}
                  >
                    {measurement.size}
                  </Text>
                  <Text style={body}>
                    {[
                      ["Chest", measurement.chest],
                      ["Length", measurement.length],
                      ["Shoulder", measurement.shoulder],
                    ]
                      .filter(([, value]) => value)
                      .map(([label, value]) => label + " " + value)
                      .join(" · ")}
                  </Text>
                </View>
              ))}
          </View>
        )}
        {!!product.about && product.about !== product.shortDescription && (
          <View style={{ gap: spacing.sm }}>
            <EditorialTitle size="card">About this piece</EditorialTitle>
            <Text style={body}>{product.about}</Text>
          </View>
        )}
        {!!(details.length || product.highlights.length) && (
          <View style={{ gap: spacing.sm }}>
            <EditorialTitle size="card">Details & care</EditorialTitle>
            {product.highlights.map((highlight, index) => (
              <Text key={index} style={body}>
                • {highlight}
              </Text>
            ))}
            {details.map(([label, value]) => (
              <View key={label} style={{ gap: spacing.xs }}>
                <Text
                  style={{
                    ...typography.labelStrong,
                    textTransform: "capitalize",
                    color: colors.text,
                  }}
                >
                  {label}
                </Text>
                <Text style={body}>{value}</Text>
              </View>
            ))}
          </View>
        )}
        <View style={{ gap: spacing.sm }}>
          <Text style={body}>Online ordering opens soon.</Text>
          <WebsiteAction
            label="View product on website"
            variant="primary"
            destination={`/merch/products/${product.slug}/`}
          />
        </View>
      </ScrollView>
      <Modal
        visible={gallery}
        onRequestClose={() => setGallery(false)}
        animationType="none"
      >
        <GestureHandlerRootView
          style={{ flex: 1, backgroundColor: galleryBackdrop }}
        >
          <GalleryViewer
            key={`${width}-${height}`}
            photos={photos}
            title={product.name}
            index={page}
            onPage={setIndex}
            protectedMedia={false}
            fromNonPremiumGuide={false}
            onClose={() => setGallery(false)}
          />
        </GestureHandlerRootView>
      </Modal>
    </>
  );
}
