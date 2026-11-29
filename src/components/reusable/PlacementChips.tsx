import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { makeStyles, radius, spacing } from "../../constants/theme";
import { placement as placementOptions, Placement } from "../../db/dbTypes";

type Props = {
  label?: string;
  value: Placement;
  onChange: (p: Placement) => void;
};

/** Wybór lokalizacji (Zapasy / Apteczka / Plecak) jako chipy. */
export default function PlacementChips({
  label = "Lokalizacja",
  value,
  onChange,
}: Props) {
  const styles = useStyles();
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {placementOptions.map(({ id, name }) => {
          const selected = value === id;
          return (
            <TouchableOpacity
              key={id}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => onChange(id as Placement)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
      marginTop: 5,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginTop: 6,
      marginBottom: spacing.md,
    },
    chip: {
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
    chipTextSelected: { color: colors.onPrimary },
  }),
);
