import { useState } from "react";
import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";

type Props = { open: boolean; close: () => void };

export default function AddItemModal({ open, close }: Props) {
  // Stany dla Modala (Formularza dodawania)
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newQuantity, setNewQuantity] = useState("1");
  const [newExpiry, setNewExpiry] = useState("");

  return (
    <Modal visible={open} animationType="slide" transparent={true}>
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
            <Button title="Anuluj" color="red" onPress={close} />
            <Button title="Zapisz" onPress={() => {}} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // Style dla przycisku i Modala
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
