import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import Storage from "expo-sqlite/kv-store";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  SectionList,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import { formatQuantity } from "../../constants/utils";
import { fetchChecklistShortages } from "../../db/checklistService";
import {
  Placement,
  placementMap,
  Product,
  Resource,
  ShoppingItem,
  ShoppingShortage,
} from "../../db/dbTypes";
import { addResource } from "../../db/resourceService";
import {
  deleteShoppingItems,
  fetchShoppingItems,
} from "../../db/shoppingService";
import ResourceModal from "../inventory/ResourceModal";
import AppButton from "../reusable/AppButton";
import EmptyState from "../reusable/EmptyState";

/** Wiersz listy – brak z checklist albo zużyty zapas. */
type Row = {
  key: string;
  product: Product;
  placement: Placement;
  ammount: number;
  /** Checklisty, na których brakuje produktu (tylko braki). */
  checklists?: string[];
  /** Id pozycji `shopping_items` (tylko zużyte). */
  shoppingId?: number;
};

const shortageRow = (s: ShoppingShortage): Row => ({
  key: `c:${s.product.id}:${s.placement}`,
  product: s.product,
  placement: s.placement,
  ammount: s.missing,
  checklists: s.checklists,
});

const itemRow = (i: ShoppingItem): Row => ({
  key: `s:${i.id}`,
  product: i.product,
  placement: i.placement,
  ammount: i.ammount,
  shoppingId: i.id,
});

// Odhaczenia to wygoda na czas zakupów (braki z checklist są wyliczane, nie
// zapisywane), więc trzymamy je w kv-store, nie w `prepper.db`
const CHECKED_KEY = "shoppingChecked";
const readChecked = (): Set<string> => {
  try {
    const raw = Storage.getItemSync(CHECKED_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((k): k is string => typeof k === "string")
        : [],
    );
  } catch {
    return new Set();
  }
};
const writeChecked = (checked: Set<string>) => {
  try {
    Storage.setItemSync(CHECKED_KEY, JSON.stringify([...checked]));
  } catch {
    // brak zapisu = odhaczenia obowiązują do restartu
  }
};

export default function ShoppingScreen() {
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();

  const [shortages, setShortages] = useState<Row[]>([]);
  const [consumed, setConsumed] = useState<Row[]>([]);
  const [checked, setChecked] = useState<Set<string>>(readChecked);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // Pozycja dodawana do zapasów (ResourceModal)
  const [restock, setRestock] = useState<Row | null>(null);

  const updateChecked = (next: Set<string>) => {
    setChecked(next);
    writeChecked(next);
  };

  const reload = useCallback(async () => {
    try {
      const [s, i] = await Promise.all([
        fetchChecklistShortages(db),
        fetchShoppingItems(db),
      ]);
      const sRows = s.map(shortageRow);
      const iRows = i.map(itemRow);
      setShortages(sRows);
      setConsumed(iRows);
      setLoaded(true);
      // Odhaczenia pozycji, których już nie ma (brak uzupełniony, pozycja
      // usunięta), nie mogą wrócić, gdy produktu znów zabraknie
      const keys = new Set([...sRows, ...iRows].map((r) => r.key));
      setChecked((prev) => {
        const next = new Set([...prev].filter((k) => keys.has(k)));
        if (next.size !== prev.size) writeChecked(next);
        return next;
      });
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać listy zakupów.");
    }
  }, [db]);

  // Odświeżanie przy wejściu na zakładkę (zapasy i checklisty mogły się zmienić)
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

  const sections = useMemo(
    () =>
      [
        { title: "Braki z checklist", data: shortages },
        { title: "Zużyte – do odkupienia", data: consumed },
      ].filter((s) => s.data.length > 0),
    [shortages, consumed],
  );
  const checkedCount = [...shortages, ...consumed].filter((r) =>
    checked.has(r.key),
  ).length;

  const toggle = (row: Row) => {
    const next = new Set(checked);
    if (next.has(row.key)) next.delete(row.key);
    else next.add(row.key);
    updateChecked(next);
  };

  /** Usuwa odhaczone zużyte pozycje; braki znikają dopiero po dodaniu zapasów. */
  const clearChecked = async () => {
    const ids = consumed
      .filter((r) => checked.has(r.key) && r.shoppingId !== undefined)
      .map((r) => r.shoppingId as number);
    try {
      await deleteShoppingItems(db, ids);
      updateChecked(new Set());
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się wyczyścić listy.");
    }
  };

  const confirmRemove = (row: Row) => {
    if (row.shoppingId === undefined) return; // brak z checklist – wyliczany
    const id = row.shoppingId;
    Alert.alert(
      "Usuń z listy",
      `Usunąć „${row.product.name}” z listy zakupów?`,
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Usuń",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteShoppingItems(db, [id]);
              reload();
            } catch {
              Alert.alert("Błąd", "Nie udało się usunąć pozycji.");
            }
          },
        },
      ],
    );
  };

  // Kupione → do zapasów; zużyta pozycja znika z listy, brak przelicza się sam
  const handleRestock = async (r: Omit<Resource, "id">) => {
    if (!restock) return;
    try {
      await addResource(db, r);
      if (restock.shoppingId !== undefined) {
        await deleteShoppingItems(db, [restock.shoppingId]);
      }
      setRestock(null);
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać zapasu.");
    }
  };

  const share = () => {
    const line = (r: Row) =>
      `${checked.has(r.key) ? "✓" : "•"} ${r.product.name} – ${formatQuantity(r.ammount, r.product)}`;
    const message = sections
      .map((s) => [`${s.title}:`, ...s.data.map(line)].join("\n"))
      .join("\n\n");
    Share.share({ message: `Lista zakupów\n\n${message}` }).catch(() => {});
  };

  const renderItem = ({ item }: { item: Row }) => {
    const done = checked.has(item.key);
    const meta = [
      placementMap[item.placement] ?? item.placement,
      item.checklists?.join(", "),
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <Pressable
        style={styles.row}
        onPress={() => toggle(item)}
        onLongPress={() => confirmRemove(item)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
      >
        <Ionicons
          name={done ? "checkbox" : "square-outline"}
          size={24}
          color={done ? colors.success : colors.textMuted}
        />
        <View style={styles.rowBody}>
          <Text style={[styles.name, done && styles.nameDone]}>
            {item.product.name}
          </Text>
          <Text style={styles.meta} numberOfLines={2}>
            {formatQuantity(item.ammount, item.product)} · {meta}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setRestock(item)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Dodaj do zapasów: ${item.product.name}`}
        >
          <Ionicons
            name="add-circle-outline"
            size={26}
            color={colors.primary}
          />
        </TouchableOpacity>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(r) => r.key}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text style={styles.sectionTitle}>{section.title}</Text>
        )}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          sections.length > 0 ? (
            <View style={styles.header}>
              <Text style={styles.hint}>
                Dotknij, aby odhaczyć. Ikona + dodaje kupiony produkt do zapasów
                – braki z checklist znikają, gdy stan jest uzupełniony.
              </Text>
              <TouchableOpacity
                onPress={share}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Udostępnij listę"
              >
                <Ionicons
                  name="share-outline"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          ) : null
        }
        ListEmptyComponent={
          loaded ? (
            <EmptyState
              icon="cart-outline"
              text="Niczego nie brakuje. Tu pojawią się braki z checklist i zużyte zapasy (opcja „Usuń i dodaj do zakupów” przy ostatniej sztuce)."
            />
          ) : null
        }
      />

      {checkedCount > 0 && (
        <View style={styles.footer}>
          <AppButton
            variant="secondary"
            icon="checkmark-done-outline"
            title={`Wyczyść odhaczone (${checkedCount})`}
            onPress={clearChecked}
          />
        </View>
      )}

      <ResourceModal
        visible={restock !== null}
        close={() => setRestock(null)}
        resource={null}
        placement={restock?.placement ?? "WAREHOUSE"}
        initialProduct={restock?.product ?? null}
        initialAmmount={restock?.ammount ?? 0}
        onSaveAdd={handleRestock}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    list: { padding: spacing.lg, paddingBottom: spacing.xxl },
    header: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.md,
      marginBottom: spacing.sm,
    },
    hint: { flex: 1, fontSize: 13, color: colors.textMuted },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.md,
      backgroundColor: colors.surface,
      padding: spacing.md,
      borderRadius: radius.sm,
      marginBottom: spacing.sm,
    },
    rowBody: { flex: 1 },
    name: { fontSize: 16, fontWeight: "600", color: colors.text },
    nameDone: { color: colors.textMuted, textDecorationLine: "line-through" },
    meta: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
    footer: {
      flexDirection: "row",
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  }),
);
