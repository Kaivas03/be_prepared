import { useSQLiteContext } from "expo-sqlite";
import React, { useState } from "react";
import {
  Button,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ChecklistsScreen() {
  const db = useSQLiteContext();
  const [checklists, setChecklists] = useState<any[]>([]);
  const [selectedChecklist, setSelectedChecklist] = useState<any | null>(null);
  const [checklistItems, setChecklistItems] = useState<any[]>([]);

  // Modal nowej listy
  const [isAddingList, setIsAddingList] = useState(false);
  const [newListName, setNewListName] = useState("");

  // const fetchChecklists = async () => {
  //   const result = await db.getAllAsync("SELECT * FROM checklists");
  //   setChecklists(result);
  // };

  // useEffect(() => {
  //   fetchChecklists();
  // }, []);

  // // Funkcja pobierająca szczegóły wybranej listy z wyliczeniem postępu
  // const openChecklist = async (checklist: any) => {
  //   setSelectedChecklist(checklist);
  //   const query = `
  //     SELECT
  //       p.name,
  //       ci.target_quantity,
  //       COALESCE((SELECT SUM(quantity) FROM inventory WHERE product_id = p.id), 0) as current_quantity
  //     FROM checklist_items ci
  //     JOIN products p ON ci.product_id = p.id
  //     WHERE ci.checklist_id = ?
  //   `;
  //   const items = await db.getAllAsync(query, [checklist.id]);
  //   setChecklistItems(items);
  // };

  // const handleCreateList = async () => {
  //   if (!newListName) return;
  //   await db.runAsync("INSERT INTO checklists (name) VALUES (?)", [
  //     newListName,
  //   ]);
  //   setNewListName("");
  //   setIsAddingList(false);
  //   fetchChecklists();
  // };

  // // Dodanie przykładowych danych do checklisty (ukryte pod przyciskiem dla Ciebie do testów)
  // const addSampleDataToCurrentList = async () => {
  //   if (!selectedChecklist) return;
  //   // Przypisujemy Fasolę (id:1) i Wodę (id:2) do tej checklisty
  //   await db.runAsync(
  //     "INSERT OR IGNORE INTO checklist_items (checklist_id, product_id, target_quantity) VALUES (?, ?, ?)",
  //     [selectedChecklist.id, 1, 15],
  //   );
  //   await db.runAsync(
  //     "INSERT OR IGNORE INTO checklist_items (checklist_id, product_id, target_quantity) VALUES (?, ?, ?)",
  //     [selectedChecklist.id, 2, 6],
  //   );
  //   openChecklist(selectedChecklist); // Odśwież
  // };

  return (
    <View style={styles.container}>
      {/* Lista Checklist */}
      <FlatList
        data={checklists}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.card}
            // onPress={() => openChecklist(item)}
          >
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardSubtitle}>
              Kliknij, aby zobaczyć szczegóły
            </Text>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          // <Text style={styles.emptyText}>Brak checklist. Utwórz pierwszą!</Text>
          <Text style={styles.emptyText}>W trakcie tworzenia</Text>
        }
      />

      <TouchableOpacity
        disabled
        style={styles.fab}
        onPress={() => setIsAddingList(true)}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* Modal - Tworzenie nowej listy */}
      <Modal visible={isAddingList} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nowa Checklista</Text>
            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. Plecak ewakuacyjny)"
              value={newListName}
              onChangeText={setNewListName}
            />
            <View style={styles.modalButtons}>
              <Button
                title="Anuluj"
                color="red"
                onPress={() => setIsAddingList(false)}
              />
              {/* <Button title="Utwórz" onPress={handleCreateList} /> */}
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal - Szczegóły Checklisty */}
      <Modal visible={selectedChecklist !== null} animationType="slide">
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsTitle}>{selectedChecklist?.name}</Text>

          <Button
            title="Dodaj testowe wymagania"
            // onPress={addSampleDataToCurrentList}
          />

          <FlatList
            data={checklistItems}
            keyExtractor={(item, index) => index.toString()}
            style={{ marginTop: 20 }}
            renderItem={({ item }) => {
              const isFulfilled = item.current_quantity >= item.target_quantity;
              return (
                <View style={styles.itemRow}>
                  <Text
                    style={[
                      styles.itemName,
                      isFulfilled && styles.itemFulfilled,
                    ]}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={[
                      styles.itemProgress,
                      isFulfilled && styles.itemProgressFulfilled,
                    ]}
                  >
                    {item.current_quantity} / {item.target_quantity} szt.
                  </Text>
                </View>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.emptyText}>Lista jest pusta.</Text>
            }
          />
          <Button title="Zamknij" onPress={() => setSelectedChecklist(null)} />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F7FA", padding: 15 },
  card: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
  },
  cardTitle: { fontSize: 18, fontWeight: "bold", color: "#2D3748" },
  cardSubtitle: { fontSize: 14, color: "#A0AEC0", marginTop: 5 },
  emptyText: { textAlign: "center", color: "#A0AEC0", marginTop: 40 },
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

  // Modale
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

  // Szczegóły
  detailsContainer: {
    flex: 1,
    padding: 20,
    backgroundColor: "#FFFFFF",
    paddingTop: 50,
  },
  detailsTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2D3748",
    marginBottom: 20,
    textAlign: "center",
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  itemName: { fontSize: 16, color: "#2D3748" },
  itemFulfilled: { color: "#48BB78", textDecorationLine: "line-through" },
  itemProgress: { fontSize: 16, fontWeight: "bold", color: "#E53E3E" },
  itemProgressFulfilled: { color: "#48BB78" },
});
