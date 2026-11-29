import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";

type Props = {
  /** Wartość od 0 do 1 */
  value: number;
  color?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export default function ProgressBar({
  value,
  color,
  height = 6,
  style,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(value, 1));

  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }, style]}>
      <View
        style={{
          width: `${clamped * 100}%`,
          height: "100%",
          backgroundColor: color ?? colors.primary,
          borderRadius: height / 2,
        }}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    track: { backgroundColor: colors.track, overflow: "hidden" },
  }),
);
