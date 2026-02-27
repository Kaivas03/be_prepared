import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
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
            <Ionicons name="close-circle" size={20} color="#A0AEC0" />
          </TouchableOpacity>
        )}
      </View>

      {/* Rozwijana lista wyników */}
      {isFocused && (
        <View style={styles.dropdown}>
          <FlatList
            data={products}
            keyExtractor={(item) => item.id.toString()}
            keyboardShouldPersistTaps="handled" // Pozwala kliknąć element listy bez zamykania klawiatury
            style={{ maxHeight: 200 }} // Ograniczenie wysokości listy
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.dropdownItem}
                onPress={() => handleSelect(item)}
              >
                <Text style={styles.itemText}>{item.name}</Text>
                {item.size && item.unit && (
                  <Text style={styles.itemSubtext}>
                    {item.size} {item.unit}
                  </Text>
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>
                Brak produktów. Dodaj go najpierw do słownika.
              </Text>
            }
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    zIndex: 10, // Ważne: żeby lista wyświetlała się nad innymi elementami formularza
  },
  label: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#2D3748",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
  },
  clearButton: {
    padding: 10,
  },
  dropdown: {
    position: "absolute", // Lista "wyskakuje" z normalnego układu
    top: 75, // Zależne od wysokości Twojego inputa i labela
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    elevation: 5, // Cień na Androidzie
    shadowColor: "#000", // Cień na iOS
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  dropdownItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#F7FAFC",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  itemText: {
    fontSize: 16,
    color: "#2D3748",
  },
  itemSubtext: {
    fontSize: 14,
    color: "#718096",
  },
  emptyText: {
    padding: 15,
    textAlign: "center",
    color: "#A0AEC0",
    fontStyle: "italic",
  },
});
