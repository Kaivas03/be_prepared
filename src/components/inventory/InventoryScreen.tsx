import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import Storage from "expo-sqlite/kv-store";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import { hasExpiration } from "../../constants/utils";
import { placement, Placement, placementMap, Resource } from "../../db/dbTypes";
import {
  addResource,
  deleteResource,
  fetchPlacementCounts,
  fetchResources,
  updateResource,
  updateResourceAmount,
} from "../../db/resourceService";
import { addShoppingItem } from "../../db/shoppingService";
import EmptyState from "../reusable/EmptyState";
import Fab from "../reusable/Fab";
import { ResourceCard, ResourceGroupCard } from "./ResourceCard";
import ResourceModal from "./ResourceModal";

// Preferencja widoku (lista / grupowanie) – wygoda, nie dane, więc kv-store
const GROUPED_KEY = "inventoryGrouped";
const readGrouped = (): boolean => {
  try {
    return Storage.getItemSync(GROUPED_KEY) === "1";
  } catch {
    return false;
  }
};

/** Wiersz listy: pojedynczy zapas albo grupa partii jednego produktu. */
type Row =
  | { kind: "single"; key: string; item: Resource }
  | { kind: "group"; key: string; productId: number; batches: Resource[] };

/** Grupowanie po produkcie z zachowaniem kolejności (od najbliższego terminu). */
const groupByProduct = (items: Resource[]): Row[] => {
  const groups = new Map<number, Resource[]>();
  items.forEach((r) => {
    const list = groups.get(r.product.id);
    if (list) list.push(r);
    else groups.set(r.product.id, [r]);
  });
  return [...groups.entries()].map(([productId, batches]) =>
    batches.length === 1
      ? { kind: "single", key: `r${batches[0].id}`, item: batches[0] }
      : { kind: "group", key: `p${productId}`, productId, batches },
  );
};

/**
 * FIFO: id partii o najbliższym terminie dla produktów z kilkoma partiami
 * (lista jest posortowana od najbliższego terminu). Partie bez terminu pomijamy.
 */
const firstBatchIds = (items: Resource[]): Set<number> => {
  const counts = new Map<number, number>();
  items.forEach((r) =>
    counts.set(r.product.id, (counts.get(r.product.id) ?? 0) + 1),
  );
  const seen = new Set<number>();
  const result = new Set<number>();
  items.forEach((r) => {
    if (seen.has(r.product.id)) return;
    seen.add(r.product.id);
    if ((counts.get(r.product.id) ?? 0) > 1 && hasExpiration(r.expiration)) {
      result.add(r.id);
    }
  });
  return result;
};

const emptyCounts = () =>
  Object.fromEntries(Object.keys(placementMap).map((k) => [k, 0])) as Record<
    Placement,
    number
  >;

export default function InventoryScreen() {
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();
  const [items, setItems] = useState<Resource[]>([]);
  const [counts, setCounts] = useState<Record<Placement, number>>(emptyCounts);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [grouped, setGrouped] = useState<boolean>(readGrouped);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [activeCategory, setActiveCategory] = useState<Placement>(
    Object.keys(placementMap).at(0) as Placement,
  );

  // Parametr trasy `placement` (np. z Pulpitu) ustawia aktywną kategorię
  const router = useRouter();
  const params = useLocalSearchParams<{ placement?: string }>();
  useEffect(() => {
    const p = params.placement;
    if (p && p in placementMap) {
      setActiveCategory(p as Placement);
      router.setParams({ placement: undefined }); // kolejne przejście z tym samym parametrem też zadziała
    }
  }, [params.placement, router]);

  // Stan modala (null = zamknięty, 'new' = dodawanie, obiekt = edycja)
  const [modalState, setModalState] = useState<Resource | "new" | null>(null);

  const reload = useCallback(async () => {
    try {
      const [, c] = await Promise.all([
        fetchResources(db, (p) => setItems(p), activeCategory),
        fetchPlacementCounts(db),
      ]);
      setCounts(c);
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać zapasów.");
    }
  }, [db, activeCategory]);

  // Odświeżanie przy wejściu na zakładkę i przy zmianie kategorii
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

  const toggleGrouped = () => {
    const next = !grouped;
    setGrouped(next);
    try {
      Storage.setItemSync(GROUPED_KEY, next ? "1" : "0");
    } catch {
      // brak zapisu = wybór obowiązuje do restartu
    }
  };

  const toggleExpanded = (productId: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });

  // Wyszukiwanie lokalne – lista kategorii jest już w pamięci
  const rows = useMemo<Row[]>(() => {
    const q = query.trim().toLocaleLowerCase("pl");
    const filtered = q
      ? items.filter((r) => r.product.name.toLocaleLowerCase("pl").includes(q))
      : items;
    return grouped
      ? groupByProduct(filtered)
      : filtered.map((item) => ({ kind: "single", key: `r${item.id}`, item }));
  }, [items, query, grouped]);

  // Liczone z całej kategorii – wyszukiwanie nie zmienia wskazanej partii
  const useFirstIds = useMemo(() => firstBatchIds(items), [items]);

  const handleAdd = async (r: Omit<Resource, "id">) => {
    try {
      const ok = await addResource(db, r);
      if (ok) {
        setModalState(null);
        reload();
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać zapasu.");
    }
  };

  const handleEdit = async (r: Resource) => {
    try {
      const ok = await updateResource(db, r);
      if (ok) {
        setModalState(null);
        reload();
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się zapisać zmian.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const ok = await deleteResource(db, id);
      if (ok) {
        setModalState(null);
        reload();
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się usunąć zapasu.");
    }
  };

  const handleDeleteAndShop = async (item: Resource) => {
    try {
      await addShoppingItem(db, item.product.id, item.placement, 1);
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać produktu do listy zakupów.");
      return;
    }
    handleDelete(item.id);
  };

  // Szybka akcja „Zużyj 1”; przy ostatniej sztuce pytamy o usunięcie zapasu
  // (Android obsługuje maks. 3 przyciski w Alert)
  const handleConsumeOne = (item: Resource) => {
    if (item.ammount <= 1) {
      Alert.alert(
        "Ostatnia sztuka",
        `Zużyto ostatnią sztukę: ${item.product.name}. Usunąć zapas?`,
        [
          { text: "Anuluj", style: "cancel" },
          {
            text: "Usuń",
            style: "destructive",
            onPress: () => handleDelete(item.id),
          },
          {
            text: "Usuń i dodaj do zakupów",
            onPress: () => handleDeleteAndShop(item),
          },
        ],
      );
      return;
    }
    const ammount = item.ammount - 1;
    // Optymistycznie – karta zmienia się od razu, bez czekania na reload
    setItems((list) =>
      list.map((r) => (r.id === item.id ? { ...r, ammount } : r)),
    );
    updateResourceAmount(db, item.id, ammount).catch(() => {
      Alert.alert("Błąd", "Nie udało się zmienić ilości.");
      reload();
    });
  };

  const renderRow = ({ item: row }: { item: Row }) =>
    row.kind === "single" ? (
      <ResourceCard
        item={row.item}
        useFirst={useFirstIds.has(row.item.id)}
        onPress={setModalState}
        onConsume={handleConsumeOne}
      />
    ) : (
      <ResourceGroupCard
        batches={row.batches}
        expanded={expanded.has(row.productId)}
        onToggle={() => toggleExpanded(row.productId)}
        onPress={setModalState}
        onConsume={handleConsumeOne}
      />
    );

  return (
    <View style={styles.container}>
      {/* Pasek zakładek */}
      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {placement.map(({ id, name }) => (
            <TouchableOpacity
              key={id}
              style={[styles.tab, activeCategory === id && styles.activeTab]}
              onPress={() => setActiveCategory(id as Placement)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeCategory === id && styles.activeTabText,
                ]}
              >
                {name} ({counts[id as Placement] ?? 0})
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Wyszukiwarka w kategorii + przełącznik grupowania */}
        <View style={styles.toolbar}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder={`Szukaj w: ${placementMap[activeCategory]}`}
              placeholderTextColor={colors.textDisabled}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
            />
            {query ? (
              <TouchableOpacity
                onPress={() => setQuery("")}
                hitSlop={8}
                accessibilityLabel="Wyczyść wyszukiwanie"
              >
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity
            style={[styles.groupBtn, grouped && styles.groupBtnActive]}
            onPress={toggleGrouped}
            accessibilityRole="switch"
            accessibilityState={{ checked: grouped }}
            accessibilityLabel="Grupuj partie tego samego produktu"
          >
            <Ionicons
              name="layers-outline"
              size={20}
              color={grouped ? colors.onPrimary : colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista */}
      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        renderItem={renderRow}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          query.trim() ? (
            <EmptyState
              icon="search-outline"
              text={`Brak zapasów pasujących do „${query.trim()}”.`}
            />
          ) : (
            <EmptyState
              icon="cube-outline"
              text={`Brak zapasów w kategorii ${placementMap[activeCategory]}.`}
              actionLabel="Dodaj zapas"
              onAction={() => setModalState("new")}
            />
          )
        }
      />

      <Fab onPress={() => setModalState("new")} />

      <ResourceModal
        visible={modalState !== null}
        close={() => setModalState(null)}
        placement={activeCategory}
        onSaveAdd={handleAdd}
        onDelete={(i) => handleDelete(i)}
        resource={modalState === "new" ? null : modalState}
        onSaveEdit={handleEdit}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    tabsContainer: {
      paddingTop: 15,
      paddingBottom: 10,
      paddingHorizontal: 10,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    tab: {
      paddingHorizontal: 20,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: colors.track,
      marginRight: 10,
    },
    activeTab: { backgroundColor: colors.primary },
    tabText: { color: colors.textSecondary, fontWeight: "600" },
    activeTabText: { color: colors.onPrimary },

    toolbar: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    searchBox: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    searchInput: {
      flex: 1,
      paddingVertical: 8,
      fontSize: 15,
      color: colors.text,
    },
    groupBtn: {
      width: 40,
      height: 40,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
      justifyContent: "center",
      alignItems: "center",
    },
    groupBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
  }),
);
