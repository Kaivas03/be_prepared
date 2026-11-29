import { Ionicons } from "@expo/vector-icons";
import {
  Stack,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import { formatQuantity } from "../../constants/utils";
import {
  Checklist,
  ChecklistItemWithStock,
  placementMap,
  Product,
  Resource,
} from "../../db/dbTypes";
import {
  addItemToChecklist,
  fetchChecklist,
  fetchChecklistItemsWithStock,
  removeItemFromChecklist,
  updateItemInChecklist,
} from "../../db/checklistService";
import { addResource } from "../../db/resourceService";
import AppButton from "../reusable/AppButton";
import EmptyState from "../reusable/EmptyState";
import ProgressBar from "../reusable/ProgressBar";
import ResourceModal from "../inventory/ResourceModal";
import ChecklistItemModal from "./ChecklistItemModal";

const isFulfilled = (i: ChecklistItemWithStock) => i.current_stock >= i.ammount;

export default function ChecklistDetailsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const checklistId = Number(id);

  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [items, setItems] = useState<ChecklistItemWithStock[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  // undefined = zamknięty, null = dodawanie, obiekt = edycja
  const [itemModal, setItemModal] = useState<
    ChecklistItemWithStock | null | undefined
  >(undefined);
  // Skrót „Dodaj do zapasów” – produkt i brakująca ilość
  const [restock, setRestock] = useState<{
    product: Product;
    missing: number;
  } | null>(null);

  const reload = useCallback(async () => {
    try {
      const [c, i] = await Promise.all([
        fetchChecklist(db, checklistId),
        fetchChecklistItemsWithStock(db, checklistId),
      ]);
      if (!c) {
        router.back(); // lista usunięta
        return;
      }
      setChecklist(c);
      setItems(i);
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać checklisty.");
    }
  }, [db, checklistId, router]);

  // Odświeżanie przy każdym wejściu (zapasy mogły się zmienić)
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

  // Brakujące na górze, spełnione niżej; w grupie kolejność z zapytania (nazwa)
  const sorted = useMemo(
    () =>
      [...items].sort(
        (a, b) => Number(isFulfilled(a)) - Number(isFulfilled(b)),
      ),
    [items],
  );
  const fulfilledCount = items.filter(isFulfilled).length;

  const handleSaveItem = async (product: Product, ammount: number) => {
    if (!checklist) return;
    try {
      if (itemModal) {
        await updateItemInChecklist(
          db,
          itemModal.id,
          checklist.placement,
          ammount,
        );
      } else {
        await addItemToChecklist(
          db,
          checklist.id,
          product.id,
          checklist.placement,
          ammount,
        );
      }
      setItemModal(undefined);
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się zapisać pozycji.");
    }
  };

  const confirmDeleteItem = (item: ChecklistItemWithStock) => {
    Alert.alert(
      "Usuń z listy",
      `Usunąć „${item.product.name}” z checklisty? Zapasy pozostaną bez zmian.`,
      [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Usuń",
          style: "destructive",
          onPress: async () => {
            try {
              await removeItemFromChecklist(db, item.id);
              setItemModal(undefined);
              reload();
            } catch {
              Alert.alert("Błąd", "Nie udało się usunąć pozycji.");
            }
          },
        },
      ],
    );
  };

  const handleRestock = async (r: Omit<Resource, "id">) => {
    try {
      await addResource(db, r);
      setRestock(null);
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać zapasu.");
    }
  };

  const renderItem = ({ item }: { item: ChecklistItemWithStock }) => {
    const done = isFulfilled(item);
    const missing = Math.max(item.ammount - item.current_stock, 0);
    const progress = item.ammount > 0 ? item.current_stock / item.ammount : 1;

    return (
      <Pressable
        style={[styles.item, done && styles.itemDone]}
        onPress={() => setItemModal(item)}
        onLongPress={() => confirmDeleteItem(item)}
        accessibilityHint="Dotknij, aby edytować; przytrzymaj, aby usunąć"
      >
        <View style={styles.itemHeader}>
          <Text style={styles.itemName} numberOfLines={2}>
            {item.product.name}
          </Text>
          {done ? (
            <Ionicons
              name="checkmark-circle"
              size={22}
              color={colors.success}
            />
          ) : (
            <Text style={[styles.missing, { color: colors.warning }]}>
              Brakuje: {missing}
            </Text>
          )}
        </View>
        <Text style={styles.itemMeta}>
          Masz {item.current_stock} / Cel{" "}
          {formatQuantity(item.ammount, item.product)}
        </Text>
        <ProgressBar
          value={progress}
          height={8}
          color={done ? colors.success : colors.warning}
          style={styles.itemProgress}
        />
        {!done && (
          <TouchableOpacity
            style={styles.restock}
            onPress={() => setRestock({ product: item.product, missing })}
            accessibilityRole="button"
          >
            <Ionicons
              name="add-circle-outline"
              size={18}
              color={colors.primary}
            />
            <Text style={styles.restockText}>Dodaj do zapasów</Text>
          </TouchableOpacity>
        )}
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: checklist?.name ?? "Checklista" }} />
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id.toString()}
        renderItem={renderItem}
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
          checklist ? (
            <View style={styles.summary}>
              {checklist.description ? (
                <Text style={styles.description}>{checklist.description}</Text>
              ) : null}
              <Text style={styles.summaryMeta}>
                Stan liczony z ważnych zapasów:{" "}
                {placementMap[checklist.placement]}
              </Text>
              {items.length > 0 && (
                <>
                  <ProgressBar
                    value={fulfilledCount / items.length}
                    color={
                      fulfilledCount === items.length
                        ? colors.success
                        : colors.primary
                    }
                    style={styles.itemProgress}
                  />
                  <Text style={styles.summaryMeta}>
                    Gotowe {fulfilledCount} z {items.length}
                  </Text>
                </>
              )}
            </View>
          ) : null
        }
        ListEmptyComponent={
          checklist ? (
            <EmptyState
              icon="list-outline"
              text="Lista jest pusta. Dodaj produkty, które powinny się na niej znaleźć."
            />
          ) : null
        }
      />

      <View
        style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}
      >
        <AppButton
          title="Dodaj produkt do listy"
          icon="add"
          onPress={() => setItemModal(null)}
        />
      </View>

      <ChecklistItemModal
        visible={itemModal !== undefined}
        onClose={() => setItemModal(undefined)}
        item={itemModal ?? null}
        existingProductIds={items.map((i) => i.id_product)}
        onSave={handleSaveItem}
        onDelete={confirmDeleteItem}
      />

      {checklist && (
        <ResourceModal
          visible={restock !== null}
          close={() => setRestock(null)}
          resource={null}
          placement={checklist.placement}
          initialProduct={restock?.product ?? null}
          initialAmmount={restock?.missing ?? 0}
          onSaveAdd={handleRestock}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    list: { padding: spacing.lg, paddingBottom: spacing.xxl },
    summary: { marginBottom: spacing.lg },
    description: { fontSize: 15, color: colors.textSecondary, marginBottom: 6 },
    summaryMeta: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
    item: {
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      padding: spacing.lg,
      marginBottom: spacing.md,
      borderWidth: 1,
      borderColor: colors.border,
    },
    itemDone: { opacity: 0.55 },
    itemHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: spacing.sm,
    },
    itemName: { flex: 1, fontSize: 16, fontWeight: "700", color: colors.text },
    missing: { fontSize: 13, fontWeight: "700" },
    itemMeta: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
    itemProgress: { marginTop: spacing.sm },
    restock: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      alignSelf: "flex-start",
      marginTop: spacing.md,
      paddingVertical: 4,
    },
    restockText: { fontSize: 14, fontWeight: "600", color: colors.primary },
    footer: {
      flexDirection: "row",
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
  }),
);
