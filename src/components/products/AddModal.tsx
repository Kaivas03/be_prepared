import { Button, Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { validateNumericInput } from "../../constants/utils";
import { Product } from "../../db/dbTypes";

type Props = {
  create: Omit<Product, "id"> | null;
  setCreate: (p: Omit<Product, "id"> | null) => void;
  handleAdd: (p: Omit<Product, "id">) => void;
};

export default function AddModal({ create, setCreate, handleAdd }: Props) {
  return (
    <Modal visible={create !== null} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        {create && (
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nowy zasób</Text>
            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. pomidor)"
              value={create.name}
              onChangeText={(e) => setCreate({ ...create, name: e })}
            />
            <Text>Dodatkowe</Text>
            <TextInput
              style={styles.input}
              placeholder="Wielkość"
              keyboardType="decimal-pad"
              value={create.size?.toString()}
              onChangeText={(e) =>
                setCreate({
                  ...create,
                  size: validateNumericInput(e, true).value,
                })
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Jednostka (np. kg)"
              value={create.unit}
              onChangeText={(e) => setCreate({ ...create, unit: e })}
            />
            <View style={styles.modalButtons}>
              <Button
                title="Anuluj"
                color="red"
                onPress={() => setCreate(null)}
              />
              <Button title="Utwórz" onPress={() => handleAdd(create)} />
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
