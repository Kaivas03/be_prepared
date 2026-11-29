import React, { useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { makeStyles } from "../../constants/theme";
import { Checklist, Placement } from "../../db/dbTypes";
import AppButton from "../reusable/AppButton";
import AppModal from "../reusable/AppModal";
import FormField from "../reusable/FormField";
import PlacementChips from "../reusable/PlacementChips";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** `null` = nowa checklista. */
  checklist: Checklist | null;
  onSave: (c: Omit<Checklist, "id"> & { id?: number }) => void;
};

export default function ChecklistFormModal({
  visible,
  onClose,
  checklist,
  onSave,
}: Props) {
  const styles = useStyles();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [placement, setPlacement] = useState<Placement>("WAREHOUSE");
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setName(checklist?.name ?? "");
      setDescription(checklist?.description ?? "");
      setPlacement(checklist?.placement ?? "WAREHOUSE");
      setError(undefined);
    }
  }, [visible, checklist]);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Nazwa jest wymagana.");
      return;
    }
    onSave({
      id: checklist?.id,
      name: trimmed,
      description: description.trim() || undefined,
      placement,
    });
  };

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={checklist ? "Edytuj checklistę" : "Nowa checklista"}
      footer={
        <>
          <AppButton variant="secondary" title="Anuluj" onPress={onClose} />
          <AppButton title="Zapisz" onPress={handleSave} />
        </>
      }
    >
      <FormField
        label="Nazwa"
        placeholder="np. Plecak ewakuacyjny 72 h"
        value={name}
        error={error}
        onChangeText={(t) => {
          setName(t);
          if (error) setError(undefined);
        }}
      />
      <FormField
        label="Opis (opcjonalnie)"
        placeholder="Dodatkowe informacje..."
        multiline
        style={styles.multiline}
        value={description}
        onChangeText={setDescription}
      />
      <PlacementChips
        label="Liczę zapasy z lokalizacji"
        value={placement}
        onChange={setPlacement}
      />
    </AppModal>
  );
}

const useStyles = makeStyles(() =>
  StyleSheet.create({
    multiline: { height: 80, textAlignVertical: "top" },
  }),
);
