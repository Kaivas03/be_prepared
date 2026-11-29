import { Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";
import AppButton from "../reusable/AppButton";

import { Product } from "../../db/dbTypes";

type Props = {
  edit: Product | null;
  setEdit: (p: Product | null) => void;
  handleEdit: (p: Product) => void;
};

export default function EditModal({ edit, setEdit, handleEdit }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Modal
      visible={edit !== null}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setEdit(null)}
    >
      <View style={styles.modalOverlay}>
        {edit && (
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{edit.name}</Text>
            <Text style={styles.label}>Nazwa</Text>
            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. pomidor)"
              placeholderTextColor={colors.textDisabled}
              value={edit.name}
              onChangeText={(e) => setEdit({ ...edit, name: e })}
            />
            <Text style={styles.label}>Wielkość</Text>
            <TextInput
              style={styles.input}
              placeholder="Wielkość"
              placeholderTextColor={colors.textDisabled}
              keyboardType="number-pad"
              value={edit.size?.toString()}
              onChangeText={(e) => setEdit({ ...edit, size: parseInt(e) })}
            />
            <Text style={styles.label}>Jednostka</Text>
            <TextInput
              style={styles.input}
              placeholder="Jednostka (np. kg)"
              placeholderTextColor={colors.textDisabled}
              value={edit.unit}
              onChangeText={(e) => setEdit({ ...edit, unit: e })}
            />
            <View style={styles.modalButtons}>
              <AppButton
                title="Anuluj"
                variant="secondary"
                onPress={() => setEdit(null)}
              />
              <AppButton title="Zapisz" onPress={() => handleEdit(edit)} />
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
      marginBottom: 6,
    },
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
