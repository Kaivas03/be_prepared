import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Keyboard,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";
import { Product } from "../../db/dbTypes";
import {
  addProduct,
  fetchProductsByName,
  matchesSearch,
  normalizeName,
} from "../../db/productService";

interface ProductPickerProps {
  onSelect: (product: Product | null) => void;
  selectedProduct?: Product | null;
}

export default function ProductPicker({
  onSelect,
  selectedProduct,
}: ProductPickerProps) {
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  // Cały słownik pobierany przy fokusie, filtrowany lokalnie (bez zapytań przy każdym znaku)
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isFocused, setIsFocused] = useState(false);
  const [adding, setAdding] = useState(false);

  // Ustawiamy początkową wartość, jeśli edytujemy formularz
  useEffect(() => {
    if (selectedProduct) {
      setSearchQuery(selectedProduct.name);
    }
  }, [selectedProduct]);

  useEffect(() => {
    if (!isFocused) return;
    fetchProductsByName(db, "", setAllProducts).catch(() =>
      Alert.alert("Błąd", "Nie udało się pobrać listy produktów."),
    );
  }, [db, isFocused]);

  const products = useMemo(
    () => matchesSearch(allProducts, searchQuery),
    [allProducts, searchQuery],
  );

  const trimmedQuery = searchQuery.trim().replace(/\s+/g, " ");
  const exactMatch = products.some(
    (p) => normalizeName(p.name) === normalizeName(trimmedQuery),
  );
  const canQuickAdd = trimmedQuery.length > 0 && !exactMatch;

  const handleSelect = (product: Product) => {
    setSearchQuery(product.name);
    setIsFocused(false);
    Keyboard.dismiss(); // Chowa klawiaturę
    onSelect(product);
  };

  const handleQuickAdd = async () => {
    if (adding) return;
    setAdding(true);
    try {
      const result = await addProduct(db, { name: trimmedQuery });
      if (!result.ok) {
        Alert.alert(
          "Błąd",
          result.error === "duplicate"
            ? "Produkt o tej nazwie już istnieje."
            : "Podaj nazwę produktu.",
        );
        return;
      }
      const product: Product = { id: result.id, name: trimmedQuery };
      setAllProducts((list) => [...list, product]);
      handleSelect(product);
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać produktu do słownika.");
    } finally {
      setAdding(false);
    }
  };

  const handleClear = () => {
    setSearchQuery("");
    onSelect(null);
    setIsFocused(true); // Otwiera listę ponownie
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Produkt</Text>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Zacznij wpisywać, np. Ryż..."
          placeholderTextColor={colors.textDisabled}
          value={searchQuery}
          onChangeText={(text) => {
            setSearchQuery(text);
            if (selectedProduct) onSelect(null); // Resetuje wybór, jeśli zmieniamy tekst
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => {
            // Małe opóźnienie, aby kliknięcie w element listy zdążyło się wykonać
            setTimeout(() => setIsFocused(false), 200);
          }}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={handleClear}
            style={styles.clearButton}
            accessibilityLabel="Wyczyść"
          >
            <Ionicons
              name="close-circle"
              size={20}
              color={colors.textDisabled}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Lista wyników w normalnym przepływie pod polem – bez pozycjonowania
          absolutnego zależnego od wysokości labela */}
      {isFocused && (
        <View style={styles.dropdown}>
          {/* ScrollView zamiast FlatList – picker jest renderowany w ScrollView
              modala, a zagnieżdżona lista wirtualizowana generuje błąd */}
          <ScrollView
            keyboardShouldPersistTaps="handled" // Pozwala kliknąć element listy bez zamykania klawiatury
            nestedScrollEnabled
            style={styles.dropdownScroll}
          >
            {products.length === 0 && !canQuickAdd && (
              <Text style={styles.emptyText}>
                Brak produktów. Wpisz nazwę, aby dodać nowy.
              </Text>
            )}
            {products.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.dropdownItem}
                onPress={() => handleSelect(item)}
              >
                <Text style={styles.itemText}>{item.name}</Text>
                {!!item.size && !!item.unit && (
                  <Text style={styles.itemSubtext}>
                    {item.size} {item.unit}
                  </Text>
                )}
              </TouchableOpacity>
            ))}
            {canQuickAdd && (
              <TouchableOpacity
                style={[styles.dropdownItem, styles.addItem]}
                onPress={handleQuickAdd}
                disabled={adding}
              >
                <Ionicons name="add" size={20} color={colors.primary} />
                <Text style={styles.addText} numberOfLines={2}>
                  Dodaj „{trimmedQuery}” do słownika
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: {
      marginBottom: 20,
    },
    label: {
      fontSize: 16,
      fontWeight: "bold",
      marginBottom: 8,
      color: colors.text,
    },
    inputContainer: {
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      backgroundColor: colors.surface,
    },
    input: {
      flex: 1,
      padding: 12,
      fontSize: 16,
      color: colors.text,
    },
    clearButton: {
      padding: 10,
    },
    dropdown: {
      marginTop: 4,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      overflow: "hidden",
    },
    dropdownScroll: {
      maxHeight: 200,
    },
    dropdownItem: {
      padding: 15,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      flexDirection: "row",
      justifyContent: "space-between",
    },
    itemText: {
      fontSize: 16,
      color: colors.text,
    },
    itemSubtext: {
      fontSize: 14,
      color: colors.textMuted,
    },
    addItem: {
      justifyContent: "flex-start",
      alignItems: "center",
      gap: 8,
    },
    addText: {
      flex: 1,
      fontSize: 16,
      fontWeight: "600",
      color: colors.primary,
    },
    emptyText: {
      padding: 15,
      textAlign: "center",
      color: colors.textDisabled,
      fontStyle: "italic",
    },
  }),
);
