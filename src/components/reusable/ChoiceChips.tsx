import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { makeStyles, radius, spacing } from "../../constants/theme";

export type ChipOption<T> = { value: T; label: string };

type Props<T> = {
  label?: string;
  options: ChipOption<T>[];
  /** Zaznaczona opcja; brak = żaden chip nie jest zaznaczony. */
  value?: T;
  onChange: (value: T) => void;
};

/** Wybór jednej z kilku opcji jako chipy (lokalizacja, wyprzedzenie, skróty dat). */
export default function ChoiceChips<T extends string | number | null>({
  label,
  options,
  value,
  onChange,
}: Props<T>) {
  const styles = useStyles();
  return (
    <View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.chips} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = value === o.value;
          return (
            <TouchableOpacity
              key={String(o.value)}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => onChange(o.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {o.label}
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
