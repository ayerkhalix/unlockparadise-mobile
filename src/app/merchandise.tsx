import { ScrollView, Text } from "react-native";
import { EditorialTitle } from "@/components/editorial-title";
import { WebsiteAction } from "@/features/profile/website-action";
import { spacing, typography, useAppTheme } from "@/theme";

export default function Merchandise() {
  const { colors } = useAppTheme();
  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.page, gap: spacing.md }}
    >
      <EditorialTitle accessibilityRole="header" size="title">
        Keep Palawan close.
      </EditorialTitle>
      <Text style={{ ...typography.body, color: colors.muted }}>
        Browse Unlock Paradise tees, layers, and everyday pieces on the website.
        Product photos, sizing, care, and ordering status are listed there.
      </Text>
      <WebsiteAction label="Browse merchandise" destination="/merch/" />
      <WebsiteAction label="Open shopping bag" destination="/merch/cart/" />
    </ScrollView>
  );
}
