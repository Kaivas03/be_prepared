import { Modal, StyleSheet, Text, TextInput, View } from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";
import AppButton from "../reusable/AppButton";

import { validateNumericInput } from "../../constants/utils";
import { Product } from "../../db/dbTypes";

type Props = {
  create: Omit<Product, "id"> | null;
  setCreate: (p: Omit<Product, "id"> | null) => void;
  handleAdd: (p: Omit<Product, "id">) => void;
};

export default function AddModal({ create, setCreate, handleAdd }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Modal
      visible={create !== null}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setCreate(null)}
    >
      <View style={styles.modalOverlay}>
        {create && (
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Nowy produkt</Text>
            <Text style={styles.label}>Nazwa</Text>
            <TextInput
              style={styles.input}
              placeholder="Nazwa (np. pomidor)"
              placeholderTextColor={colors.textDisabled}
              value={create.name}
              onChangeText={(e) => setCreate({ ...create, name: e })}
            />
            <Text style={styles.label}>Wielkość</Text>
            <TextInput
              style={styles.input}
              placeholder="Wielkość"
              placeholderTextColor={colors.textDisabled}
              keyboardType="decimal-pad"
              value={create.size?.toString()}
              onChangeText={(e) =>
                setCreate({
                  ...create,
                  size: validateNumericInput(e, true).value,
                })
              }
            />
            <Text style={styles.label}>Jednostka</Text>
            <TextInput
              style={styles.input}
              placeholder="Jednostka (np. kg)"
              placeholderTextColor={colors.textDisabled}
              value={create.unit}
              onChangeText={(e) => setCreate({ ...create, unit: e })}
            />
            <View style={styles.modalButtons}>
              <AppButton
                title="Anuluj"
                variant="secondary"
                onPress={() => setCreate(null)}
              />
              <AppButton title="Utwórz" onPress={() => handleAdd(create)} />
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
