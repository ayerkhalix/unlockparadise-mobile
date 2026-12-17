import { useEffect, useState } from "react";
import { useLocalSearchParams } from "expo-router";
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
import { publishedCategoriesForArea } from "@/lib/api/contracts";
import {
  defaultDiscoveryFilters,
  discoveryFilterCount,
  discoveryFiltersForCategory,
} from "@/lib/api/discovery-filters";
import { filterAccent, radius, spacing, useAppTheme } from "@/theme";
import { BrowseFilters } from "./browse-filters";
import { DestinationFeed } from "./destination-feed";
import { useMapCatalog } from "./queries";

export function DestinationsScreen() {
  const { push, area, category } = useLocalSearchParams<{
    push?: string;
    area?: string;
    category?: string;
  }>();
  return (
    <BrowseFeed
      key={push ?? "browse"}
      initialArea={push && typeof area === "string" ? area : undefined}
      initialCategory={push ? category : undefined}
    />
  );
}

function BrowseFeed({
  initialArea,
  initialCategory,
}: {
  initialArea?: string;
  initialCategory?: string;
}) {
  const { colors, scheme, typography } = useAppTheme();
  const filterColor = filterAccent[scheme];
  const { width } = useWindowDimensions();
  const frame = Math.min(width, 600);
  const { headerInset, onScroll, resetHeader } = useTabHeader();
  const [controlsHeight, setControlsHeight] = useState(0);
  const catalog = useMapCatalog();
  const [area, setArea] = useState(initialArea);
  const [areaMenuOpen, setAreaMenuOpen] = useState(false);
  const [selectedCategory, setCategory] = useState(initialCategory ?? "");
  const [filters, setFilters] = useState(defaultDiscoveryFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [gridHeight, setGridHeight] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const searchTerm = searchInput.trim();
  const activeSearch = searchOpen && searchTerm ? search : "";
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchTerm), 150);
    return () => clearTimeout(timer);
  }, [searchTerm]);
  const areas = catalog.data?.areas ?? [];
  const selectedArea = areas.find(({ slug }) => slug === area);
  const areaLabel =
    selectedArea?.name ?? (area === "" ? "All Palawan" : "Choose area");
  const availability = selectedArea
    ? catalog.data?.availability[selectedArea.slug]
    : undefined;
  const categories = publishedCategoriesForArea(
    catalog.data,
    selectedArea?.slug,
  );
  const category =
    !catalog.data || categories.some(({ slug }) => slug === selectedCategory)
      ? selectedCategory
      : "";
  const activeFilters = discoveryFilterCount(filters);
  const showCategories =
    (selectedArea && !categories.length) ||
    (!category && !activeSearch && !activeFilters);
  function selectCategory(slug: string) {
    if (slug !== category) resetHeader?.();
    setFilters((current) => discoveryFiltersForCategory(current, slug));
    setCategory(slug);
  }
  const controls = (
    <View
      onLayout={(event) => setControlsHeight(event.nativeEvent.layout.height)}
      style={{
        width: frame,
        alignSelf: "center",
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
        gap: spacing.md,
      }}
    >
      <View style={{ paddingHorizontal: spacing.page, gap: spacing.xs }}>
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
            expanded={searchOpen}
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
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            gap: spacing.md,
          }}
        >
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
              flexShrink: 1,
              minHeight: 48,
              gap: spacing.xs,
              opacity: pressed ? 0.7 : 1,
            })}
            hitSlop={{ top: 2, bottom: 2 }}
          >
            <Text
              style={{
                ...typography.label,
                color: colors.muted,
                flexShrink: 1,
              }}
            >
              {areaLabel}
            </Text>
            {!!areas.length && (
              <Icon name="down" size={16} color={colors.accent} />
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              activeFilters ? `Filters, ${activeFilters} active` : "Filters"
            }
            accessibilityState={{
              expanded: filtersOpen,
              disabled: !catalog.data,
            }}
            disabled={!catalog.data}
            onPress={() => setFiltersOpen(true)}
            style={({ pressed }) => ({
              minHeight: 48,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "flex-end",
              gap: spacing.sm,
              opacity: !catalog.data ? 0.45 : pressed ? 0.7 : 1,
            })}
          >
            <Icon name="filters" size={18} color={filterColor} />
            <Text style={{ ...typography.labelStrong, color: filterColor }}>
              {activeFilters ? `Filters · ${activeFilters}` : "Filters"}
            </Text>
          </Pressable>
        </View>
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
              minHeight: 48,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: colors.line,
              backgroundColor: colors.surface,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              marginTop: spacing.xs,
            }}
          />
        )}
      </View>
      {!!categories.length && (
        <CategoryDock
          categories={categories}
          selected={category}
          onSelect={selectCategory}
          compact
          discovery
          filters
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
        filters={filters}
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
                coverArea={selectedArea?.slug ?? ""}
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
                    : !catalog.data && catalog.isError
                      ? "Categories unavailable"
                      : "We’re still exploring this area. New destinations will be added soon."
                }
                loading={catalog.isPending && !catalog.isPaused}
                skeleton="categories"
                onRetry={
                  !catalog.data && catalog.isError
                    ? () => void catalog.refetch()
                    : undefined
                }
              />
            )
          ) : undefined
        }
      />
      {filtersOpen && (
        <BrowseFilters
          category={category}
          filters={filters}
          onClose={() => setFiltersOpen(false)}
          onReset={() => {
            resetHeader?.();
            setFilters(defaultDiscoveryFilters);
          }}
          onApply={(next) => {
            resetHeader?.();
            setFilters(next);
            setFiltersOpen(false);
          }}
        />
      )}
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
                resetHeader?.();
                if (
                  slug &&
                  !publishedCategoriesForArea(catalog.data, slug).some(
                    (item) => item.slug === category,
                  )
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
