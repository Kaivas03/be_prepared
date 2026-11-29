import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import {
  daysUntil,
  expirationColor,
  formatDaysLeft,
  formatDaysRelative,
  formatQuantity,
  hasExpiration,
  parseDate,
  pluralPl,
} from "../../constants/utils";
import { Resource } from "../../db/dbTypes";

function ExpirationText({
  expiration,
  prefix,
}: {
  expiration: string;
  prefix: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!expiration) return null;
  if (!hasExpiration(expiration)) {
    return <Text style={styles.itemDate}>Bez terminu ważności</Text>;
  }
  const days = daysUntil(expiration);
  return (
    <Text style={[styles.itemDate, { color: expirationColor(days, colors) }]}>
      {prefix} {parseDate(expiration)} ({formatDaysLeft(days)})
    </Text>
  );
}

/** Planowana data zużycia (jeśli ustawiona). */
function UseByText({ useBy }: { useBy?: string }) {
  const styles = useStyles();
  if (!useBy) return null;
  return (
    <Text style={styles.itemDate}>
      Zużyć do: {parseDate(useBy)} ({formatDaysRelative(daysUntil(useBy))})
    </Text>
  );
}

/** Wskazówka FIFO: partia o najbliższym terminie spośród kilku partii produktu. */
function FifoBadge() {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.fifoBadge}>
      <Ionicons
        name="arrow-down-circle-outline"
        size={13}
        color={colors.text}
      />
      <Text style={styles.fifoText}>Zużyj najpierw</Text>
    </View>
  );
}

function ConsumeButton({
  onPress,
  label,
}: {
  onPress: () => void;
  label: string;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={styles.consumeBtn}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
    >
      <Ionicons name="remove" size={16} color={colors.text} />
      <Text style={styles.consumeText}>Zużyj 1</Text>
    </TouchableOpacity>
  );
}

type CardProps = {
  item: Resource;
  /** Partia o najbliższym terminie spośród kilku partii tego produktu. */
  useFirst?: boolean;
  onPress: (r: Resource) => void;
  onConsume: (r: Resource) => void;
};

/** Pojedynczy zapas (jedna partia). */
export function ResourceCard({
  item,
  useFirst = false,
  onPress,
  onConsume,
}: CardProps) {
  const styles = useStyles();
  return (
    <Pressable style={styles.card} onPress={() => onPress(item)}>
      <View style={styles.cardBody}>
        <View style={styles.cardHeader}>
          <Text style={styles.itemName}>{item.product.name}</Text>
          <Text style={styles.itemQuantity}>
            {formatQuantity(item.ammount, item.product)}
          </Text>
        </View>
        <ExpirationText expiration={item.expiration} prefix="Ważne do:" />
        <UseByText useBy={item.use_by} />
        {useFirst && <FifoBadge />}
      </View>
      <ConsumeButton
        onPress={() => onConsume(item)}
        label={`Zużyj 1: ${item.product.name}`}
      />
    </Pressable>
  );
}

type GroupProps = {
  /** Partie jednego produktu posortowane od najbliższego terminu. */
  batches: Resource[];
  expanded: boolean;
  onToggle: () => void;
  onPress: (r: Resource) => void;
  onConsume: (r: Resource) => void;
};

/**
 * Kilka partii tego samego produktu: suma ilości i najbliższy termin.
 * „Zużyj 1” w nagłówku zdejmuje z partii o najbliższym terminie (FIFO).
 */
export function ResourceGroupCard({
  batches,
  expanded,
  onToggle,
  onPress,
  onConsume,
}: GroupProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const first = batches[0];
  // FIFO ma sens tylko, gdy najbliższa partia ma termin ważności
  const fifo = hasExpiration(first.expiration);
  const total = batches.reduce((sum, r) => sum + r.ammount, 0);

  return (
    <View style={styles.groupCard}>
      <Pressable
        style={styles.groupHeader}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
      >
        <View style={styles.cardBody}>
          <View style={styles.cardHeader}>
            <Text style={styles.itemName}>{first.product.name}</Text>
            <Text style={styles.itemQuantity}>
              {formatQuantity(total, first.product)}
            </Text>
          </View>
          <ExpirationText
            expiration={first.expiration}
            prefix="Najbliższy termin:"
          />
          <View style={styles.batchesRow}>
            <Ionicons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.textMuted}
            />
            <Text style={styles.batchesText}>
              {batches.length}{" "}
              {pluralPl(batches.length, "partia", "partie", "partii")}
            </Text>
          </View>
        </View>
        <ConsumeButton
          onPress={() => onConsume(first)}
          label={`Zużyj 1 z najbliższej partii: ${first.product.name}`}
        />
      </Pressable>

      {expanded &&
        batches.map((b, i) => (
          <Pressable key={b.id} style={styles.batch} onPress={() => onPress(b)}>
            <View style={styles.cardBody}>
              <Text style={styles.batchQuantity}>
                {formatQuantity(b.ammount, b.product)}
              </Text>
              <ExpirationText expiration={b.expiration} prefix="Ważne do:" />
              <UseByText useBy={b.use_by} />
              {fifo && i === 0 && <FifoBadge />}
            </View>
            <ConsumeButton
              onPress={() => onConsume(b)}
              label={`Zużyj 1: ${b.product.name}, ważne do ${parseDate(b.expiration)}`}
            />
          </Pressable>
        ))}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      padding: 15,
      borderRadius: radius.md,
      marginHorizontal: 15,
      marginTop: 10,
      shadowColor: colors.shadow,
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 2,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    groupCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      marginHorizontal: 15,
      marginTop: 10,
      shadowColor: colors.shadow,
      shadowOpacity: 0.05,
      shadowRadius: 5,
      elevation: 2,
      overflow: "hidden",
    },
    groupHeader: {
      padding: 15,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
    },
    batch: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      paddingVertical: 10,
      paddingRight: 15,
      paddingLeft: 27,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    batchesRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 4,
    },
    batchesText: { fontSize: 12, color: colors.textMuted },
    batchQuantity: { fontSize: 14, fontWeight: "600", color: colors.text },
    cardBody: { flex: 1 },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: spacing.sm,
    },
    itemName: {
      flexShrink: 1,
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
    },
    itemQuantity: { fontSize: 14, color: colors.textMuted, fontWeight: "bold" },
    itemDate: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
    fifoBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      alignSelf: "flex-start",
      marginTop: 6,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: radius.sm,
      backgroundColor: colors.track,
    },
    fifoText: { fontSize: 11, fontWeight: "700", color: colors.text },
    consumeBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
    },
    consumeText: { fontSize: 13, fontWeight: "600", color: colors.text },
  }),
);
