import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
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
import { fetchProductsByName } from "../../db/productService";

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
  const [products, setProducts] = useState<Product[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  // Ustawiamy początkową wartość, jeśli edytujemy formularz
  useEffect(() => {
    if (selectedProduct) {
      setSearchQuery(selectedProduct.name);
    }
  }, [selectedProduct]);

  // Pobieranie danych z bazy przy każdej zmianie tekstu (kiedy pole jest aktywne)
  useEffect(() => {
    if (isFocused) {
      fetchProductsByName(db, searchQuery, (fetchedProducts) => {
        setProducts(fetchedProducts);
      });
    }
  }, [searchQuery, isFocused]);

  const handleSelect = (product: Product) => {
    setSearchQuery(product.name);
    setIsFocused(false);
    Keyboard.dismiss(); // Chowa klawiaturę
    onSelect(product);
  };

  const handleClear = () => {
    setSearchQuery("");
    setProducts([]);
    onSelect(null);
    setIsFocused(true); // Otwiera listę ponownie
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Wybierz:</Text>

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
          <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
            <Ionicons
              name="close-circle"
              size={20}
              color={colors.textDisabled}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Rozwijana lista wyników */}
      {isFocused && (
        <View style={styles.dropdown}>
          {/* ScrollView zamiast FlatList – picker jest renderowany w ScrollView
              modala, a zagnieżdżona lista wirtualizowana generuje błąd */}
          <ScrollView
            keyboardShouldPersistTaps="handled" // Pozwala kliknąć element listy bez zamykania klawiatury
            nestedScrollEnabled
            style={{ maxHeight: 200 }} // Ograniczenie wysokości listy
          >
            {products.length === 0 ? (
              <Text style={styles.emptyText}>
                Brak produktów. Dodaj go najpierw do słownika.
              </Text>
            ) : (
              products.map((item) => (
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
              ))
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
      zIndex: 10, // Ważne: żeby lista wyświetlała się nad innymi elementami formularza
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
      position: "absolute", // Lista "wyskakuje" z normalnego układu
      top: 75, // Zależne od wysokości Twojego inputa i labela
      left: 0,
      right: 0,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      elevation: 5, // Cień na Androidzie
      shadowColor: colors.shadow, // Cień na iOS
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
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
    emptyText: {
      padding: 15,
      textAlign: "center",
      color: colors.textDisabled,
      fontStyle: "italic",
    },
  }),
);
