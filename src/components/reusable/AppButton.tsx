import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { makeStyles, radius, useTheme } from "../../constants/theme";

type Variant = "primary" | "secondary" | "danger";

type Props = {
  title?: string;
  onPress: () => void;
  variant?: Variant;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Wymagane dla przycisku z samą ikoną. */
  accessibilityLabel?: string;
};

export default function AppButton({
  title,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: Props) {
  const inactive = disabled || loading;
  const styles = useStyles();
  const { colors } = useTheme();
  const palette: Record<Variant, { bg: string; fg: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary },
    secondary: { bg: colors.secondary, fg: colors.onSecondary },
    danger: { bg: colors.danger, fg: colors.onDanger },
  };
  const { bg, fg } = palette[variant];

  return (
    <TouchableOpacity
      style={[
        styles.button,
        { backgroundColor: bg },
        inactive && styles.inactive,
        style,
      ]}
      onPress={onPress}
      disabled={inactive}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          {title ? (
            <Text style={[styles.text, { color: fg }]}>{title}</Text>
          ) : null}
        </>
      )}
    </TouchableOpacity>
  );
}

const useStyles = makeStyles(() =>
  StyleSheet.create({
    button: {
      flex: 1,
      flexDirection: "row",
      gap: 6,
      padding: 14,
      borderRadius: radius.sm,
      alignItems: "center",
      justifyContent: "center",
    },
    inactive: { opacity: 0.6 },
    text: { fontWeight: "bold", fontSize: 16 },
  }),
);
