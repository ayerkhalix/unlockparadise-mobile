import { useEffect, useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useTabHeader } from "@/components/tab-header";
import { ChoiceDialog } from "@/components/choice-dialog";
import { EditorialTitle } from "@/components/editorial-title";
import { Icon } from "@/components/icon";
import { RoundAction } from "@/components/round-action";
import { StatusPanel } from "@/components/status-panel";
import { CategoryCards, CategoryDock } from "@/features/map/discovery-controls";
import { discoveryAreaLabels } from "@/features/map/map-canvas.types";
import { radius, spacing, useAppTheme } from "@/theme";
import { DestinationFeed } from "./destination-feed";
import { useMapCatalog } from "./queries";

export function DestinationsScreen() {
  const { colors, typography } = useAppTheme();
  const { width } = useWindowDimensions();
  const frame = Math.min(width, 600);
  const { headerInset, onScroll, resetHeader } = useTabHeader();
  const [controlsHeight, setControlsHeight] = useState(0);
  const catalog = useMapCatalog();
  const [area, setArea] = useState<string>();
  const [areaMenuOpen, setAreaMenuOpen] = useState(false);
  const [category, setCategory] = useState("");
  const [gridHeight, setGridHeight] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const searchTerm = searchInput.trim();
  const activeSearch = searchOpen && searchTerm ? search : "";
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchTerm), 250);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const areas = (catalog.data?.areas ?? []).filter(({ slug }) =>
    Object.hasOwn(discoveryAreaLabels, slug),
  );
  const selectedArea = areas.find(({ slug }) => slug === area);
  const areaLabel =
    selectedArea?.name ?? (area === "" ? "All Palawan" : "Choose area");
  const availability = selectedArea
    ? catalog.data?.availability[selectedArea.slug]
    : undefined;
  const categories = (catalog.data?.categories ?? []).filter(
    ({ slug }) => !availability || (availability[slug] ?? 0) > 0,
  );
  const showCategories = !category && !activeSearch;
  function selectCategory(slug: string) {
    if (slug !== category) resetHeader?.();
    setCategory(slug);
  }
  const controls = (
    <View
      onLayout={(event) => setControlsHeight(event.nativeEvent.layout.height)}
      style={{
        width: frame,
        alignSelf: "center",
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
        gap: spacing.xs,
      }}
    >
      <View style={{ paddingHorizontal: spacing.page }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: spacing.sm,
          }}
        >
          <EditorialTitle
            accessibilityRole="header"
            size="title"
            style={{ flex: 1 }}
          >
            Browse
          </EditorialTitle>
          <RoundAction
            icon={searchOpen ? "close" : "search"}
            label={searchOpen ? "Close search" : "Search destinations"}
            onPress={() => {
              resetHeader?.();
              if (searchOpen) {
                setSearchInput("");
                setSearch("");
              }
              setSearchOpen(!searchOpen);
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Destination area, ${areaLabel}`}
          accessibilityState={{ expanded: areaMenuOpen }}
          onPress={() => setAreaMenuOpen(true)}
          disabled={!areas.length}
          style={({ pressed }) => ({
            alignSelf: "flex-start",
            flexDirection: "row",
            alignItems: "center",
            minHeight: 44,
            gap: spacing.xs,
            opacity: pressed ? 0.7 : 1,
          })}
          hitSlop={{ top: 2, bottom: 2 }}
        >
          <Text style={{ ...typography.label, color: colors.muted }}>
            {areaLabel}
          </Text>
          {!!areas.length && (
            <Icon name="down" size={16} color={colors.accent} />
          )}
        </Pressable>
        {searchOpen && (
          <TextInput
            accessibilityLabel="Search destinations"
            placeholder="Search destinations"
            placeholderTextColor={colors.muted}
            autoFocus
            returnKeyType="search"
            value={searchInput}
            maxLength={200}
            onChangeText={setSearchInput}
            style={{
              ...typography.body,
              color: colors.text,
              minHeight: 46,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              paddingHorizontal: spacing.md,
            }}
          />
        )}
      </View>
      {!!categories.length && (
        <CategoryDock
          discovery
          filters
          compact
          categories={categories}
          selected={category}
          onSelect={selectCategory}
        />
      )}
    </View>
  );
  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background }}
      onLayout={(event) => setGridHeight(event.nativeEvent.layout.height)}
    >
      <DestinationFeed
        header={controls}
        compact
        headerInset={headerInset}
        onScroll={onScroll}
        area={selectedArea?.slug}
        category={category}
        search={activeSearch}
        expected={
          (selectedArea ? availability : catalog.data?.categoryCounts)?.[
            category
          ]
        }
        idleContent={
          showCategories ? (
            categories.length ? (
              <CategoryCards
                discovery
                categories={categories}
                onSelect={selectCategory}
                viewportHeight={Math.max(
                  0,
                  gridHeight - headerInset - controlsHeight,
                )}
              />
            ) : (
              <StatusPanel
                title={
                  catalog.isPending
                    ? "Loading categories"
                    : catalog.isError
                      ? "Categories unavailable"
                      : "No destinations in this area yet"
                }
                loading={catalog.isPending && !catalog.isPaused}
                skeleton="categories"
                onRetry={
                  catalog.isError ? () => void catalog.refetch() : undefined
                }
              />
            )
          ) : undefined
        }
      />
      {areaMenuOpen && (
        <ChoiceDialog
          title="Destination area"
          onClose={() => setAreaMenuOpen(false)}
          options={[{ name: "All Palawan", slug: "" }, ...areas].map(
            ({ name, slug }) => ({
              label: name,
              selected: slug === area,
              onPress: () => {
                if (slug === area) return;
                setArea(slug);
                if (
                  slug &&
                  category &&
                  !catalog.data?.availability[slug]?.[category]
                ) {
                  selectCategory("");
                }
              },
            }),
          )}
        />
      )}
    </View>
  );
}
