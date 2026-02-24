import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  Button,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function InventoryScreen() {
  const db = useSQLiteContext();
  const [items, setItems] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>(["Wszystko"]);
  const [activeCategory, setActiveCategory] = useState("Wszystko");

  // Stany dla Modala (Formularza dodawania)
  const [modalVisible, setModalVisible] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [newExpiry, setNewExpiry] = useState("");

  const fetchData = async () => {
    // 1. Pobieranie unikalnych kategorii z tabeli produktów
    const catResult = await db.getAllAsync<{ category: string }>(
      "SELECT DISTINCT category FROM products",
    );
    const loadedCategories = ["Wszystko", ...catResult.map((c) => c.category)];
    setCategories(loadedCategories);

    // 2. Pobieranie przedmiotów z użyciem JOIN
    let query = `
      SELECT i.id, i.quantity, i.expiry_date, p.name, p.category 
      FROM inventory i
      JOIN products p ON i.product_id = p.id
    `;
    let params: string[] = [];

    if (activeCategory !== "Wszystko") {
      query += " WHERE p.category = ?";
      params.push(activeCategory);
    }

    query += " ORDER BY i.expiry_date ASC";
    const result = await db.getAllAsync(query, params);
    setItems(result);
  };

  useEffect(() => {
    fetchData();
  }, [activeCategory]);

  // Funkcja zapisująca nowy przedmiot
  const handleAddItem = async () => {
    if (!newName || !newCategory) {
      alert("Nazwa i kategoria są wymagane!");
      return;
    }

    try {
      // 1. Sprawdzamy, czy produkt już istnieje w słowniku 'products'
      const existingProduct = await db.getFirstAsync<{ id: number }>(
        "SELECT id FROM products WHERE name = ?",
        [newName],
      );

      let productId;

      if (existingProduct) {
        productId = existingProduct.id;
      } else {
        // 2. Jeśli nie istnieje, dodajemy do słownika
        const insertProd = await db.runAsync(
          "INSERT INTO products (name, category) VALUES (?, ?)",
          [newName, newCategory],
        );
        productId = insertProd.lastInsertRowId;
      }

      // 3. Dodajemy konkretną sztukę do 'inventory'
      await db.runAsync(
        "INSERT INTO inventory (product_id, quantity, expiry_date) VALUES (?, ?, ?)",
        [productId, parseInt(newQuantity) || 1, newExpiry || null],
      );

      // Zamykamy modal i odświeżamy listę
      setModalVisible(false);
      setNewName("");
      setNewCategory("");
      setNewExpiry("");
      setNewQuantity("1");
      fetchData();
    } catch (error) {
      console.error("Błąd zapisu:", error);
    }
  };

  return (
    <View style={styles.container}>
      {/* Pasek zakładek */}
      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.tab,
                activeCategory === category && styles.activeTab,
              ]}
              onPress={() => setActiveCategory(category)}
            >
              <Text
                style={[
                  styles.tabText,
                  activeCategory === category && styles.activeTabText,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Lista */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemQuantity}>{item.quantity} szt.</Text>
            </View>
            <Text style={styles.itemCategory}>{item.category}</Text>
            {item.expiry_date && (
              <Text style={styles.itemDate}>Ważne do: {item.expiry_date}</Text>
            )}
          </View>
        )}
      />

      {/* Przycisk dodawania (Floating Action Button) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal / Okno Dialogowe do dodawania */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Dodaj produkt</Text>

            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. Fasola)"
              value={newName}
              onChangeText={setNewName}
            />
            <TextInput
              style={styles.input}
              placeholder="Kategoria (np. Żywność)"
              value={newCategory}
              onChangeText={setNewCategory}
            />
            <TextInput
              style={styles.input}
              placeholder="Ilość"
              keyboardType="numeric"
              value={newQuantity}
              onChangeText={setNewQuantity}
            />
            <TextInput
              style={styles.input}
              placeholder="Data ważności (YYYY-MM-DD) opcjonalnie"
              value={newExpiry}
              onChangeText={setNewExpiry}
            />

            <View style={styles.modalButtons}>
              <Button
                title="Anuluj"
                color="red"
                onPress={() => setModalVisible(false)}
              />
              <Button title="Zapisz" onPress={handleAddItem} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA" },
  tabsContainer: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#EDF2F7",
    marginRight: 10,
  },
  activeTab: { backgroundColor: "#2B6CB0" },
  tabText: { color: "#4A5568", fontWeight: "600" },
  activeTabText: { color: "#FFFFFF" },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 15,
    marginTop: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemName: { fontSize: 16, fontWeight: "bold", color: "#2D3748" },
  itemQuantity: { fontSize: 14, color: "#718096", fontWeight: "bold" },
  itemCategory: { fontSize: 12, color: "#A0AEC0", marginTop: 2 },
  itemDate: { fontSize: 12, color: "#E53E3E", marginTop: 4 },

  // Style dla przycisku i Modala
  fab: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "#2B6CB0",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
  },
  fabText: { color: "white", fontSize: 30, fontWeight: "bold" },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    backgroundColor: "white",
    margin: 20,
    padding: 20,
    borderRadius: 12,
    elevation: 5,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", marginBottom: 15 },
  input: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 10,
  },
});
