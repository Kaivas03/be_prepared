import { useState } from "react";
import {
  Button,
  Modal,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { formatDateToSave, validateNumericInput } from "../../constants/utils";
import { Placement, Product, Resource } from "../../db/dbTypes";
import AppDateTimePicker from "../reusable/AppDateTimePicker";
import ProductPicker from "../reusable/ProductSelect";

type Props = {
  open: boolean;
  close: () => void;
  placement: Placement;
  handleAdd: (r: Omit<Resource, "id">, s: () => void) => void;
};

export default function AddItemModal({
  open,
  close,
  placement,
  handleAdd,
}: Props) {
  const [resource, setResource] = useState<Partial<Resource>>({ ammount: 0 });
  const [product, setProduct] = useState<Product | null>(null);
  const [addRemind, setAddRemind] = useState<boolean>(false);

  const changeResource = (c: Partial<Resource>) =>
    setResource({ ...resource, ...c });

  const handleClose = () => {
    close();
    setProduct(null);
    setResource({ ammount: 0 });
    setAddRemind(false);
  };

  return (
    <Modal visible={open} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Dodaj zasób</Text>

          <ProductPicker
            selectedProduct={product}
            onSelect={(p) => setProduct(p)}
          />

          <TextInput
            style={styles.input}
            placeholder="Ilość"
            keyboardType="number-pad"
            value={resource.ammount?.toString() ?? ""}
            onChangeText={(e) =>
              changeResource({
                ammount: validateNumericInput(e, false, 1000).value,
              })
            }
          />
          <AppDateTimePicker
            mode="date"
            onChange={(e) =>
              changeResource({ expiration: formatDateToSave(e) })
            }
            value={
              resource.expiration ? new Date(resource.expiration) : new Date()
            }
            label="Data ważności"
          />
          <TextInput
            style={styles.input}
            placeholder="Notatka"
            value={resource.comment ?? ""}
            onChangeText={(e) => changeResource({ comment: e })}
          />

          <View style={styles.row}>
            <Text style={styles.label}>Dodaj powiadomienie:</Text>
            <Switch
              value={addRemind}
              onValueChange={(value) => setAddRemind(value)}
              trackColor={{ false: "#767577", true: "#81b0ff" }}
              thumbColor={addRemind ? "#2B6CB0" : "#f4f3f4"}
            />
          </View>
          {addRemind && (
            <AppDateTimePicker
              mode="datetime"
              onChange={(e) =>
                changeResource({ remind: formatDateToSave(e, true) })
              }
              value={resource.remind ? new Date(resource.remind) : new Date()}
              label="Data powiadomienia"
            />
          )}
          {addRemind && (
            <TextInput
              style={styles.input}
              placeholder="Tekst powiadomienia"
              value={resource.remind_text ?? ""}
              onChangeText={(e) => changeResource({ remind_text: e })}
            />
          )}

          <View style={styles.modalButtons}>
            <Button title="Anuluj" color="red" onPress={handleClose} />
            <Button
              title="Dodaj"
              onPress={() => {
                product &&
                  resource?.ammount &&
                  resource?.expiration &&
                  handleAdd(
                    {
                      placement: placement,
                      product: product,
                      ammount: resource.ammount,
                      expiration: resource.expiration,
                      comment: resource.comment ?? "",
                      remind: addRemind ? resource.remind : undefined,
                      remind_text: addRemind ? resource.remind_text : undefined,
                    },
                    handleClose,
                  );
              }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  label: { fontSize: 16, fontWeight: "bold" },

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
