import { useEffect, useState } from "react";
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
import { Resource } from "../../db/dbTypes";
import AppDateTimePicker from "../reusable/AppDateTimePicker";

type Props = {
  open: boolean;
  close: () => void;
  resource: Resource | null;
  changeResource: (r: Partial<Resource>) => void;
  handleEdit: (r: Resource) => void;
  handleDel: (id: number) => void;
};

export default function EditItemModal({
  open,
  close,
  resource,
  changeResource,
  handleEdit,
  handleDel,
}: Props) {
  const [addRemind, setAddRemind] = useState<boolean>(false);

  useEffect(() => {
    resource?.remind && setAddRemind(true);
  }, [resource]);

  return (
    <Modal visible={open} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        {resource && (
          <View style={styles.modalContent}>
            <Text
              style={styles.modalTitle}
            >{`Edytuj ${resource.product.name}`}</Text>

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
              <Button title="Anuluj" color="red" onPress={close} />
              <Button
                title="Zużyj"
                color="green"
                onPress={() => {
                  resource && handleDel(resource.id);
                }}
              />
              <Button
                title="Zapisz"
                onPress={() => {
                  resource &&
                    handleEdit({
                      ...resource,
                      remind: addRemind ? resource.remind : undefined,
                      remind_text: addRemind ? resource.remind_text : undefined,
                    });
                }}
              />
            </View>
          </View>
        )}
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
