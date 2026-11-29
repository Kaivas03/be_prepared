import { MaterialIcons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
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
  deleteProduct,
  fetchProducts,
  fetchProductsByName,
  updateProduct,
} from "../../db/productService";
import { useDebounce } from "../../hooks/common";
import AddModal from "./AddModal";
import DeleteModal from "./DeleteModal";
import EditModal from "./EditModal";

export default function ProductsModal() {
  const [products, setProducts] = useState<Product[]>([]);
  const [create, setCreate] = useState<Omit<Product, "id"> | null>(null);
  const [edit, setEdit] = useState<Product | null>(null);
  const [deleteOpen, setDeleteOpen] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();

  useEffect(() => {
    fetchProducts(db, (p) => setProducts(p));
  }, []);

  useDebounce(
    () => {
      fetchProductsByName(db, search, (p) => setProducts(p));
    },
    300,
    [search],
  );

  const handleAdd = async (obj: Omit<Product, "id">) => {
    try {
      const ok = await addProduct(db, obj);
      if (ok) {
        setCreate(null);
        fetchProductsByName(db, search, (p) => setProducts(p));
      } else {
        Alert.alert("Nie można dodać", `Nazwa już istnieje`, [
          { text: "Rozumiem", style: "cancel" },
        ]);
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się dodać produktu.");
    }
  };

  const handleEdit = async (obj: Product) => {
    try {
      const ok = await updateProduct(db, obj);
      if (ok) {
        setEdit(null);
        fetchProductsByName(db, search, (p) => setProducts(p));
      } else {
        Alert.alert("Nie można edytować", `Nazwa już istnieje`, [
          { text: "Rozumiem", style: "cancel" },
        ]);
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się zapisać zmian.");
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const ok = await deleteProduct(db, id);
      setDeleteOpen(null);
      if (ok) {
        fetchProductsByName(db, search, (p) => setProducts(p));
      } else {
        Alert.alert(
          "Nie można usunąć",
          `Produkt jest obecnie przypisany do Twoich zapasów lub checklisty. Usuń go najpierw stamtąd.`,
          [{ text: "Rozumiem", style: "cancel" }],
        );
      }
    } catch {
      setDeleteOpen(null);
      Alert.alert("Błąd", "Nie udało się usunąć produktu.");
    }
  };

  return (
    <View style={styles.detailsContainer}>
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
        contentContainerStyle={{ paddingBottom: 120 }}
        renderItem={({ item }) => (
          <Pressable style={styles.itemRow} onPress={() => setEdit(item)}>
            <Text style={styles.itemName}>
              {item.name} {item.size ?? ""} {item.unit ?? ""}
            </Text>

            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                setDeleteOpen(item.id);
              }}
            >
              <MaterialIcons name="delete" size={22} color={colors.danger} />
            </TouchableOpacity>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Brak produktów</Text>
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

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    emptyText: {
      textAlign: "center",
      color: colors.textDisabled,
      marginTop: 40,
    },
    fab: {
      position: "absolute",
      bottom: 60,
      right: 20,
      backgroundColor: colors.primary,
      width: 60,
      height: 60,
      borderRadius: 30,
      justifyContent: "center",
      alignItems: "center",
      elevation: 5,
    },
    fabText: { color: colors.onPrimary, fontSize: 30, fontWeight: "bold" },

    searchWrapper: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 16,
      paddingHorizontal: 14,
      height: 50,
      marginBottom: 20,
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

    // Szczegóły
    detailsContainer: {
      flex: 1,
      padding: 20,
      backgroundColor: colors.surface,
    },
    itemRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      padding: 15,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemName: { fontSize: 16, color: colors.text },
  }),
);
