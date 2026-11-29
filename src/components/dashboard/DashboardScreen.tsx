import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import EmptyState from "../reusable/EmptyState";
import ProgressBar from "../reusable/ProgressBar";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import {
  daysUntil,
  EXPIRING_SOON_DAYS as SOON_DAYS,
  expirationColor,
  formatDaysLeft,
  formatDaysRelative,
  formatQuantity,
  parseDate,
  pluralPl,
} from "../../constants/utils";
import { fetchChecklistsWithProgress } from "../../db/checklistService";
import {
  ChecklistWithProgress,
  InventoryStats,
  Placement,
  placementMap,
  PlannedResource,
  Resource,
} from "../../db/dbTypes";
import {
  fetchExpiringResources,
  fetchInventoryStats,
  fetchPlannedResources,
} from "../../db/resourceService";

const EXPIRING_LIMIT = 10;
const PLANNED_LIMIT = 5;

const products = (n: number) =>
  `${n} ${pluralPl(n, "produkt", "produkty", "produktów")}`;

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();

  const [stats, setStats] = useState<InventoryStats | null>(null);
  const [expiring, setExpiring] = useState<Resource[]>([]);
  const [checklists, setChecklists] = useState<ChecklistWithProgress[]>([]);
  const [planned, setPlanned] = useState<PlannedResource[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [s, e, c, p] = await Promise.all([
        fetchInventoryStats(db, SOON_DAYS),
        fetchExpiringResources(db, SOON_DAYS, EXPIRING_LIMIT),
        fetchChecklistsWithProgress(db),
        fetchPlannedResources(db, PLANNED_LIMIT),
      ]);
      setStats(s);
      setExpiring(e);
      setChecklists(c);
      setPlanned(p);
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać danych pulpitu.");
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const openInventory = (placement: Placement) =>
    router.push({ pathname: "/inventory", params: { placement } });

  const total = stats
    ? Object.values(stats.byPlacement).reduce((a, b) => a + b, 0)
    : 0;

  // Karta statusu
  let status: {
    color: string;
    icon: React.ComponentProps<typeof Ionicons>["name"];
    title: string;
    text?: string;
  } | null = null;
  if (stats) {
    if (stats.expired > 0) {
      status = {
        color: colors.danger,
        icon: "alert-circle",
        title: `${products(stats.expired)} po terminie`,
        text:
          stats.expiringSoon > 0
            ? `${products(stats.expiringSoon)} traci ważność w ciągu ${SOON_DAYS} dni`
            : undefined,
      };
    } else if (stats.expiringSoon > 0) {
      status = {
        color: colors.warning,
        icon: "time",
        title: `${products(stats.expiringSoon)} traci ważność w ciągu ${SOON_DAYS} dni`,
      };
    } else {
      status = {
        color: colors.success,
        icon: "checkmark-circle",
        title: "Wszystko aktualne",
        text:
          total > 0
            ? `Żaden zapas nie traci ważności w ciągu ${SOON_DAYS} dni.`
            : "Nie masz jeszcze żadnych zapasów.",
      };
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {status && (
        <View style={[styles.card, { borderLeftColor: status.color }]}>
          <Ionicons name={status.icon} size={32} color={status.color} />
          <View style={styles.cardBody}>
            <Text style={styles.cardTitle}>{status.title}</Text>
            {status.text ? (
              <Text style={styles.cardText}>{status.text}</Text>
            ) : null}
          </View>
        </View>
      )}

      {stats && (
        <View style={styles.tiles}>
          {(Object.keys(placementMap) as Placement[]).map((p) => (
            <Pressable
              key={p}
              style={styles.tile}
              onPress={() => openInventory(p)}
              accessibilityRole="button"
            >
              <Text style={styles.tileCount}>{stats.byPlacement[p]}</Text>
              <Text style={styles.tileLabel} numberOfLines={2}>
                {placementMap[p]}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.sectionTitle}>Kończy się ważność</Text>
      {expiring.length === 0
        ? stats && (
            <EmptyState
              icon={total > 0 ? "checkmark-done-outline" : "cube-outline"}
              text={
                total > 0
                  ? `Brak zapasów z terminem w ciągu ${SOON_DAYS} dni.`
                  : "Brak zapasów."
              }
              actionLabel={total > 0 ? undefined : "Dodaj zapas"}
              onAction={
                total > 0 ? undefined : () => openInventory("WAREHOUSE")
              }
            />
          )
        : expiring.map((item) => {
            const days = daysUntil(item.expiration);
            const color = expirationColor(days, colors);
            return (
              <Pressable
                key={item.id}
                style={styles.itemRow}
                onPress={() => openInventory(item.placement)}
              >
                <View style={styles.itemMain}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {formatQuantity(item.ammount, item.product)} ·{" "}
                    {placementMap[item.placement] ?? item.placement}
                  </Text>
                </View>
                <View style={styles.itemRight}>
                  <Text style={[styles.itemDays, { color }]}>
                    {formatDaysLeft(days)}
                  </Text>
                  <Text style={styles.itemDate}>
                    {parseDate(item.expiration)}
                  </Text>
                </View>
              </Pressable>
            );
          })}

      {planned.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
            Zaplanowane do zużycia
          </Text>
          {planned.map((item) => {
            const days = daysUntil(item.use_by);
            return (
              <Pressable
                key={item.id}
                style={styles.itemRow}
                onPress={() => openInventory(item.placement)}
              >
                <View style={styles.itemMain}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.product.name}
                  </Text>
                  <Text style={styles.itemMeta} numberOfLines={1}>
                    {formatQuantity(item.ammount, item.product)} ·{" "}
                    {placementMap[item.placement] ?? item.placement}
                  </Text>
                </View>
                <View style={styles.itemRight}>
                  <Text
                    style={[
                      styles.itemDays,
                      { color: days < 0 ? colors.warning : colors.text },
                    ]}
                  >
                    {formatDaysRelative(days)}
                  </Text>
                  <Text style={styles.itemDate}>{parseDate(item.use_by)}</Text>
                </View>
              </Pressable>
            );
          })}
        </>
      )}

      <Text style={[styles.sectionTitle, styles.sectionSpacing]}>
        Gotowość checklist
      </Text>
      {checklists.length === 0 ? (
        <Text style={styles.mutedText}>Nie masz jeszcze checklist.</Text>
      ) : (
        checklists.map((c) => {
          const progress =
            c.total_items > 0 ? c.fulfilled_items / c.total_items : 0;
          const done = c.total_items > 0 && c.fulfilled_items >= c.total_items;
          return (
            <Pressable
              key={c.id}
              style={styles.checklistRow}
              onPress={() =>
                router.push({
                  pathname: "/checklist/[id]",
                  params: { id: c.id.toString() },
                })
              }
            >
              <View style={styles.checklistHeader}>
                <Text style={styles.itemName} numberOfLines={1}>
                  {c.name}
                </Text>
                <Text style={styles.itemMeta}>
                  {c.fulfilled_items}/{c.total_items}
                </Text>
              </View>
              <ProgressBar
                value={progress}
                color={done ? colors.success : colors.primary}
              />
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: spacing.xl, paddingBottom: spacing.xxl * 2 },
    card: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      padding: spacing.lg,
      borderRadius: radius.md,
      borderLeftWidth: 6,
      marginBottom: spacing.lg,
    },
    cardBody: { flex: 1, marginLeft: spacing.md },
    cardTitle: { color: colors.text, fontSize: 17, fontWeight: "bold" },
    cardText: { color: colors.textSecondary, marginTop: spacing.xs },
    tiles: {
      flexDirection: "row",
      gap: spacing.sm,
      marginBottom: spacing.xl,
    },
    tile: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.md,
      alignItems: "center",
    },
    tileCount: { color: colors.text, fontSize: 22, fontWeight: "bold" },
    tileLabel: {
      color: colors.textMuted,
      fontSize: 12,
      textAlign: "center",
      marginTop: spacing.xs,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: spacing.sm,
    },
    sectionSpacing: { marginTop: spacing.xl },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      padding: spacing.md,
      borderRadius: radius.sm,
      marginBottom: spacing.sm,
    },
    itemMain: { flex: 1, marginRight: spacing.sm },
    itemName: {
      fontSize: 16,
      color: colors.text,
      fontWeight: "600",
      flexShrink: 1,
    },
    itemMeta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    itemRight: { alignItems: "flex-end" },
    itemDays: { fontSize: 14, fontWeight: "bold" },
    itemDate: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    checklistRow: {
      backgroundColor: colors.surface,
      padding: spacing.md,
      borderRadius: radius.sm,
      marginBottom: spacing.sm,
    },
    checklistHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: spacing.sm,
    },
    mutedText: { color: colors.textMuted },
  }),
);
