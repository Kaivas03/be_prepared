import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import {
  makeStyles,
  radius,
  setThemeMode,
  spacing,
  themeModes,
  useTheme,
  useThemeMode,
} from "../../constants/theme";
import AppButton from "./AppButton";
import AppModal from "./AppModal";

type Props = {
  visible: boolean;
  onClose: () => void;
};

export default function ThemeModal({ visible, onClose }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const mode = useThemeMode();

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Motyw"
      footer={
        <AppButton title="Zamknij" variant="secondary" onPress={onClose} />
      }
    >
      {themeModes.map(({ id, name, icon }) => {
        const active = mode === id;
        return (
          <TouchableOpacity
            key={id}
            style={[styles.option, active && styles.optionActive]}
            onPress={() => setThemeMode(id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
          >
            <Ionicons
              name={icon}
              size={22}
              color={active ? colors.onPrimary : colors.textSecondary}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {name}
            </Text>
            {active ? (
              <Ionicons name="checkmark" size={22} color={colors.onPrimary} />
            ) : null}
          </TouchableOpacity>
        );
      })}
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      marginBottom: spacing.sm,
    },
    optionActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    label: { flex: 1, fontSize: 16, color: colors.text },
    labelActive: { color: colors.onPrimary, fontWeight: "bold" },
  }),
);
