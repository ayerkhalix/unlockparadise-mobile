import { useState } from "react";
import { Text, View } from "react-native";
import { Action } from "@/components/action";
import { ChoiceDialog } from "@/components/choice-dialog";
import { cultureTitles, type CultureTitle } from "@/lib/culture-title";
import { supabase } from "@/lib/auth/supabase";
import { useAccount } from "@/lib/query/provider";
import { spacing, useAppTheme } from "@/theme";

export function CultureTitlePicker() {
  const { identity, verifiedOwner } = useAccount();
  const { colors, typography } = useAppTheme();
  const selected = identity?.cultureTitle;
  const [open, setOpen] = useState(!selected);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  if (!verifiedOwner || !supabase) return null;
  const auth = supabase.auth;
  async function choose(title: CultureTitle) {
    if (busy || title === selected) return;
    setBusy(true);
    setError(false);
    try {
      const result = await auth.updateUser({ data: { culture_title: title } });
      setError(Boolean(result.error));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: spacing.xs }}>
      <Action
        label={
          selected ? "Culture title, " + selected : "Choose your culture title"
        }
        displayLabel={selected ? "Culture title · " + selected : undefined}
        align="leading"
        variant="secondary"
        trailingIcon="chevron"
        busy={busy}
        onPress={() => setOpen(true)}
      />
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ ...typography.caption, color: colors.danger }}
        >
          Couldn’t update your title. Try again.
        </Text>
      )}
      {open && (
        <ChoiceDialog
          title="Choose your culture title"
          message="Choose how this traveler badge should read."
          compact
          onClose={() => setOpen(false)}
          options={cultureTitles.map((title) => ({
            label: title,
            selected: title === selected,
            onPress: () => void choose(title),
          }))}
        />
      )}
    </View>
  );
}
