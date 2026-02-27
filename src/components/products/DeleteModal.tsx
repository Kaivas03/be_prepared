import { Button, Modal, StyleSheet, Text, View } from "react-native";

type Props = {
  deleteOpen: number | null;
  setDeleteOpen: (p: number | null) => void;
  handleDelete: (p: number) => void;
};

export default function DeleteModal({
  deleteOpen,
  setDeleteOpen,
  handleDelete,
}: Props) {
  return (
    <Modal
      visible={deleteOpen !== null}
      animationType="slide"
      transparent={true}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Usuwanie</Text>
          <Text>
            Uwaga! Usunięcie może się nie powieść jeśli dany zasób jest używany
            w checkliście albo jest w zapasach
          </Text>
          <View style={styles.modalButtons}>
            <Button title="Anuluj" onPress={() => setDeleteOpen(null)} />
            <Button
              title="Usuń"
              color="red"
              onPress={() => {
                deleteOpen && handleDelete(deleteOpen);
              }}
            />
          </View>
        </View>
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
