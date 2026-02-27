import { MaterialIcons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  Alert,
  Button,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Product } from "../../db/dbTypes";
import {
  addProduct,
  deleteProduct,
  fetchProducts,
  updateProduct,
} from "../../db/productService";
import {
  requestNotificationPermissions,
  scheduleExpiryNotification,
  sendImmediateNotification,
} from "../../services/notificationService";
import AddModal from "./AddModal";
import DeleteModal from "./DeleteModal";
import EditModal from "./EditModal";

export default function ProductsModal() {
  const [products, setProducts] = useState<Product[]>([]);
  const [create, setCreate] = useState<Omit<Product, "id"> | null>(null);
  const [edit, setEdit] = useState<Product | null>(null);
  const [deleteOpen, setDeleteOpen] = useState<number | null>(null);
  const db = useSQLiteContext();

  useEffect(() => {
    // Prosimy o uprawnienia zaraz po wejściu na pulpit
    requestNotificationPermissions();
    fetchProducts(db, (p) => setProducts(p));
  }, []);

  const handleTestSchedule = () => {
    // Planujemy powiadomienie na za 10 sekund od teraz
    const futureDate = new Date(Date.now() + 10000);
    scheduleExpiryNotification("Fasola w puszce", futureDate);
    Alert.alert("Zaplanowano!", "Powiadomienie pojawi się za 10 sekund.");
  };

  const handleAdd = async (obj: Omit<Product, "id">) => {
    const id = await addProduct(db, obj);
    if (id) {
      setCreate(null);
      fetchProducts(db, (p) => setProducts(p));
    } else {
      Alert.alert(
        "Nie można dodać", // Tytuł
        `Nazwa już istnieje`, // Treść
        [{ text: "Rozumiem", style: "cancel" }], // Przyciski
      );
    }
  };

  const handleEdit = async (obj: Product) => {
    const ok = await updateProduct(db, obj);
    if (ok) {
      setEdit(null);
      fetchProducts(db, (p) => setProducts(p));
    } else {
      Alert.alert(
        "Nie można edytować", // Tytuł
        `Nazwa już istnieje`, // Treść
        [{ text: "Rozumiem", style: "cancel" }], // Przyciski
      );
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await deleteProduct(db, id);
    if (ok) {
      setDeleteOpen(null);
      fetchProducts(db, (p) => setProducts(p));
    } else {
      setDeleteOpen(null);
      Alert.alert(
        "Nie można usunąć", // Tytuł
        `Zasób jest obecnie przypisany do Twoich zapasów lub checklisty. Usuń go najpierw stamtąd.`, // Treść
        [{ text: "Rozumiem", style: "cancel" }], // Przyciski
      );
    }
  };

  return (
    <View style={styles.detailsContainer}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          gap: 20,
        }}
      >
        <Button
          title="Wyślij powiadomienie teraz"
          onPress={sendImmediateNotification}
        />

        <Button
          title="Zaplanuj przypomnienie (10s)"
          color="orange"
          onPress={handleTestSchedule}
        />
      </View>

      <FlatList
        data={products}
        keyExtractor={(item, index) => index.toString()}
        style={{ marginTop: 20 }}
        renderItem={({ item }) => {
          // const isFulfilled = item.current_quantity >= item.target_quantity;
          return (
            <Pressable style={styles.itemRow} onPress={() => setEdit(item)}>
              <Text
                style={[
                  styles.itemName,
                  // isFulfilled && styles.itemFulfilled
                ]}
              >
                {item.name} {item.size ?? ""}
                {item.unit ?? ""}
              </Text>

              <TouchableOpacity onPress={() => setDeleteOpen(item.id)}>
                <MaterialIcons name="delete" size={24} color="red" />
              </TouchableOpacity>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Lista jest pusta.</Text>
        }
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setCreate({ name: "" })}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <AddModal create={create} setCreate={setCreate} handleAdd={handleAdd} />
      <EditModal edit={edit} setEdit={setEdit} handleEdit={handleEdit} />
      <DeleteModal
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        handleDelete={handleDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  emptyText: { textAlign: "center", color: "#A0AEC0", marginTop: 40 },
  fab: {
    position: "absolute",
    bottom: 40,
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
