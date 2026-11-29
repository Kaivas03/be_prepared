import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { makeStyles, spacing, useTheme } from "../../constants/theme";
import AppButton from "./AppButton";

type Props = {
  text: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  actionLabel?: string;
  onAction?: () => void;
};

export default function EmptyState({
  text,
  icon = "file-tray-outline",
  actionLabel,
  onAction,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.container}>
      <Ionicons name={icon} size={48} color={colors.textDisabled} />
      <Text style={styles.text}>{text}</Text>
      {actionLabel && onAction ? (
        <AppButton
          title={actionLabel}
          onPress={onAction}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { alignItems: "center", marginTop: 40, padding: spacing.xl },
    text: {
      textAlign: "center",
      color: colors.textDisabled,
      marginTop: spacing.md,
      fontSize: 16,
    },
    action: { flex: 0, marginTop: spacing.lg, paddingHorizontal: spacing.xxl },
  }),
);
