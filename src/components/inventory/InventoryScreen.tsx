import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  placement,
  Placement,
  placementMap,
  Product,
  Resource,
} from "../../db/dbTypes";
import { fetchProducts } from "../../db/productService";
import { fetchResources } from "../../db/resourceService";
import AddItemModal from "./AddItemModal";
import ProductList from "./ProductList";

export default function InventoryScreen() {
  const db = useSQLiteContext();
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<Resource[]>([]);
  const [activeCategory, setActiveCategory] = useState<Placement>(
    Object.keys(placementMap).at(0) as Placement,
  );
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    fetchProducts(db, (p) => setProducts(p));
  }, []);

  useEffect(() => {
    fetchResources(db, (p) => setItems(p), activeCategory);
  }, [activeCategory]);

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
                {name}
              </Text>
            </TouchableOpacity>
          ))}
          {/* <TouchableOpacity key={"add"} style={[styles.tab]} onPress={() => {}}>
            <Text style={[styles.tabText]}>{"+ Dodaj kategorie"}</Text>
          </TouchableOpacity> */}
        </ScrollView>
      </View>

      {/* Lista */}
      <ProductList items={items} />

      {/* Przycisk dodawania (Floating Action Button) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal / Okno Dialogowe do dodawania */}
      <AddItemModal open={modalVisible} close={() => setModalVisible(false)} />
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
});
