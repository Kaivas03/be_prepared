import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import { Product, ProductWithUsage } from "../../db/dbTypes";
import {
  deleteProduct,
  fetchProductsWithUsage,
  getProductUsage,
  ProductUsage,
} from "../../db/productService";
import { useDebounce } from "../../hooks/common";
import EmptyState from "../reusable/EmptyState";
import Fab from "../reusable/Fab";
import ProductFormModal from "./ProductFormModal";

type FormState = { product: Product | null; initialName?: string } | null;

const formatSize = (p: Product) =>
  [p.size != null ? String(p.size).replace(".", ",") : null, p.unit]
    .filter(Boolean)
    .join(" ");

/** „2 zapasach i 1 checkliście” */
const describeUsage = ({ resources, checklists }: ProductUsage) =>
  [
    resources > 0 &&
      `${resources} ${resources === 1 ? "zapasie" : "zapasach"}`,
    checklists > 0 &&
      `${checklists} ${checklists === 1 ? "checkliście" : "checklistach"}`,
  ]
    .filter(Boolean)
    .join(" i ");

export default function ProductsModal() {
  const [products, setProducts] = useState<ProductWithUsage[]>([]);
  const [form, setForm] = useState<FormState>(null);
  const [search, setSearch] = useState("");
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    try {
      setProducts(await fetchProductsWithUsage(db, search));
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać produktów.");
    }
  }, [db, search]);

  // Odpala się też przy montowaniu – osobny useEffect niepotrzebny
  useDebounce(load, 300, [search]);

  const handleSaved = () => {
    setForm(null);
    load();
  };

  const handleDelete = async (product: Product) => {
    try {
      const usage = await getProductUsage(db, product.id);
      if (usage.resources > 0 || usage.checklists > 0) {
        Alert.alert(
          "Nie można usunąć",
          `Produkt „${product.name}” jest używany w ${describeUsage(usage)}. Usuń go najpierw stamtąd.`,
          [{ text: "Rozumiem", style: "cancel" }],
        );
        return;
      }
      Alert.alert("Usunąć produkt?", `„${product.name}” zniknie ze słownika.`, [
        { text: "Anuluj", style: "cancel" },
        {
          text: "Usuń",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteProduct(db, product.id);
              setForm(null);
              load();
            } catch {
              Alert.alert("Błąd", "Nie udało się usunąć produktu.");
            }
          },
        },
      ]);
    } catch {
      Alert.alert("Błąd", "Nie udało się sprawdzić użycia produktu.");
    }
  };

  const trimmedSearch = search.trim();

  return (
    <View style={styles.container}>
      <View style={styles.searchWrapper}>
        <MaterialIcons name="search" size={20} color={colors.textMuted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Szukaj produktu..."
          placeholderTextColor={colors.textMuted}
          style={styles.searchInput}
        />
      </View>

      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        renderItem={({ item }) => {
          const size = formatSize(item);
          return (
            <Pressable
              style={styles.itemRow}
              onPress={() => setForm({ product: item })}
              accessibilityRole="button"
            >
              <View style={styles.itemText}>
                <Text style={styles.itemName}>{item.name}</Text>
                {size ? <Text style={styles.itemSize}>{size}</Text> : null}
              </View>
              <View
                style={styles.counter}
                accessibilityLabel={`Zapasy: ${item.resource_count}`}
              >
                <Ionicons
                  name="cube-outline"
                  size={16}
                  color={
                    item.resource_count > 0
                      ? colors.textSecondary
                      : colors.textDisabled
                  }
                />
                <Text
                  style={[
                    styles.counterText,
                    item.resource_count === 0 && styles.counterTextEmpty,
                  ]}
                >
                  {item.resource_count}
                </Text>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          trimmedSearch ? (
            <EmptyState
              icon="search-outline"
              text={`Brak produktu „${trimmedSearch}”`}
              actionLabel="Dodaj do słownika"
              onAction={() =>
                setForm({ product: null, initialName: trimmedSearch })
              }
            />
          ) : (
            <EmptyState
              icon="pricetags-outline"
              text="Słownik produktów jest pusty"
              actionLabel="Dodaj pierwszy produkt"
              onAction={() => setForm({ product: null })}
            />
          )
        }
      />

      <Fab
        onPress={() => setForm({ product: null })}
        style={{ bottom: 20 + insets.bottom }}
      />

      <ProductFormModal
        visible={form !== null}
        product={form?.product ?? null}
        initialName={form?.initialName}
        onClose={() => setForm(null)}
        onSaved={handleSaved}
        onDelete={handleDelete}
      />
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      padding: spacing.xl,
      paddingBottom: 0,
      backgroundColor: colors.surface,
    },
    searchWrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: radius.lg,
      paddingHorizontal: 14,
      height: 50,
      marginBottom: spacing.md,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    searchInput: {
      flex: 1,
      marginLeft: 10,
      fontSize: 16,
      color: colors.text,
    },
    itemRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xs,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemText: { flex: 1 },
    itemName: { fontSize: 16, fontWeight: "bold", color: colors.text },
    itemSize: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
    counter: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      marginLeft: spacing.md,
    },
    counterText: { fontSize: 14, color: colors.textSecondary },
    counterTextEmpty: { color: colors.textDisabled },
  }),
);
