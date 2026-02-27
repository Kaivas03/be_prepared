import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { placement, Placement, placementMap, Resource } from "../../db/dbTypes";
import {
  addResource,
  deleteResource,
  fetchResources,
  updateResource,
} from "../../db/resourceService";
import AddItemModal from "./AddItemModal";
import EditItemModal from "./EditItemModal";

export default function InventoryScreen() {
  const db = useSQLiteContext();
  const [items, setItems] = useState<Resource[]>([]);
  const [activeCategory, setActiveCategory] = useState<Placement>(
    Object.keys(placementMap).at(0) as Placement,
  );
  const [modalVisible, setModalVisible] = useState(false);
  const [editVisible, setEditVisible] = useState<Resource | null>(null);

  useEffect(() => {
    fetchResources(db, (p) => setItems(p), activeCategory);
  }, [activeCategory]);

  const handleAdd = async (r: Omit<Resource, "id">, onSuccess: () => void) => {
    const ok = await addResource(db, r);
    if (ok) {
      setModalVisible(false);
      onSuccess();
      fetchResources(db, (p) => setItems(p), activeCategory);
    }
  };

  const handleEdit = async (r: Resource) => {
    const ok = await updateResource(db, r);
    if (ok) {
      setEditVisible(null);
      fetchResources(db, (p) => setItems(p), activeCategory);
    }
  };

  const handleDel = async (id: number) => {
    const ok = await deleteResource(db, id);
    if (ok) {
      setEditVisible(null);
      fetchResources(db, (p) => setItems(p), activeCategory);
    }
  };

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
      <FlatList
        data={items}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => setEditVisible(item)}>
            <View style={styles.cardHeader}>
              <Text style={styles.itemName}>{item.product.name}</Text>
              <Text style={styles.itemQuantity}>{item.ammount} szt.</Text>
            </View>
            <Text style={styles.itemCategory}>{item.placement}</Text>
            {item.expiration && (
              <Text style={styles.itemDate}>Ważne do: {item.expiration}</Text>
            )}
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Brak zapasów. Dodaj pierwszy!</Text>
        }
      />

      {/* Przycisk dodawania (Floating Action Button) */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal / Okno Dialogowe do dodawania */}
      <AddItemModal
        open={modalVisible}
        close={() => setModalVisible(false)}
        placement={activeCategory}
        handleAdd={(a, s) => handleAdd(a, s)}
      />
      <EditItemModal
        handleDel={(i) => handleDel(i)}
        resource={editVisible}
        open={editVisible !== null}
        handleEdit={handleEdit}
        changeResource={(r: Partial<Resource>) => {
          editVisible && setEditVisible({ ...editVisible, ...r });
        }}
        close={() => setEditVisible(null)}
      />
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

  emptyText: { textAlign: "center", color: "#A0AEC0", marginTop: 40 },
});
