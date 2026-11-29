import { Modal, StyleSheet, Text, View } from "react-native";
import { makeStyles } from "../../constants/theme";
import AppButton from "../reusable/AppButton";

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
  const styles = useStyles();
  return (
    <Modal
      visible={deleteOpen !== null}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setDeleteOpen(null)}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Usuwanie</Text>
          <Text style={styles.body}>
            Uwaga! Usunięcie może się nie powieść jeśli dany produkt jest
            używany w checkliście albo jest w zapasach
          </Text>
          <View style={styles.modalButtons}>
            <AppButton
              title="Anuluj"
              variant="secondary"
              onPress={() => setDeleteOpen(null)}
            />
            <AppButton
              title="Usuń"
              variant="danger"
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

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    body: { color: colors.textSecondary, fontSize: 15 },
    // Modale
    modalOverlay: {
      flex: 1,
      justifyContent: "center",
      backgroundColor: colors.overlay,
    },
    modalContent: {
      backgroundColor: colors.surface,
      margin: 20,
      padding: 20,
      borderRadius: 12,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: "bold",
      marginBottom: 15,
      color: colors.text,
    },
    input: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 10,
      marginBottom: 10,
      color: colors.text,
      backgroundColor: colors.background,
    },
    modalButtons: {
      flexDirection: "row",
      gap: 10,
      marginTop: 10,
    },
  }),
);
