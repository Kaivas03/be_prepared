import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { Product } from "../../db/dbTypes";

type Props = {
  edit: Product | null;
  setEdit: (p: Product | null) => void;
  handleEdit: (p: Product) => void;
};

export default function EditModal({ edit, setEdit, handleEdit }: Props) {
  return (
    <Modal visible={edit !== null} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        {edit && (
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{edit.name}</Text>
            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. pomidor)"
              value={edit.name}
              onChangeText={(e) => setEdit({ ...edit, name: e })}
            />
            <Text>Dodatkowe</Text>
            <TextInput
              style={styles.input}
              placeholder="Wielkość"
              keyboardType="number-pad"
              value={edit.size?.toString()}
              onChangeText={(e) => setEdit({ ...edit, size: parseInt(e) })}
            />
            <TextInput
              style={styles.input}
              placeholder="Jednostka (np. kg)"
              value={edit.unit}
              onChangeText={(e) => setEdit({ ...edit, unit: e })}
            />
            <View style={styles.modalButtons}>
              <Button
                title="Anuluj"
                color="red"
                onPress={() => setEdit(null)}
              />
              <Button title="Zapisz" onPress={() => handleEdit(edit)} />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
});
