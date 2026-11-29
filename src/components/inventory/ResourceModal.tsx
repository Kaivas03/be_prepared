import moment from "moment";
import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";
import { formatDateToSave, validateNumericInput } from "../../constants/utils";
import { Placement, Product, Resource } from "../../db/dbTypes";
import {
  hasNotificationPermission,
  requestNotificationPermissions,
} from "../../services/notificationService";
import AppButton from "../reusable/AppButton";
import AppDateTimePicker from "../reusable/AppDateTimePicker";
import AppModal from "../reusable/AppModal";
import FormField from "../reusable/FormField";
import PlacementChips from "../reusable/PlacementChips";
import ProductPicker from "../reusable/ProductSelect";

/**
 * Domyślny termin przypomnienia: 7 dni przed końcem ważności o 9:00;
 * jeśli to już przeszłość – jutro o 9:00.
 */
const defaultRemindDate = (expiration?: string): string => {
  const base = expiration ? moment(expiration, "YYYY-MM-DD") : moment();
  let date = base.clone().subtract(7, "days").hour(9).minute(0).second(0);
  if (!date.isAfter(moment())) {
    date = moment().add(1, "day").hour(9).minute(0).second(0);
  }
  return formatDateToSave(date.toDate(), true);
};

type Props = {
  visible: boolean;
  close: () => void;
  resource: Resource | null;
  placement: Placement;
  /** Tryb dodawania: wstępnie wybrany produkt (np. skrót z checklisty). */
  initialProduct?: Product | null;
  /** Tryb dodawania: wstępna ilość. */
  initialAmmount?: number;
  onSaveAdd?: (r: Omit<Resource, "id">) => void;
  onSaveEdit?: (r: Resource) => void;
  onDelete?: (id: number) => void;
};

export default function ResourceModal({
  visible,
  close,
  resource,
  placement,
  initialProduct = null,
  initialAmmount = 0,
  onSaveAdd,
  onSaveEdit,
  onDelete,
}: Props) {
  const isEditMode = resource !== null;
  const styles = useStyles();
  const { colors } = useTheme();

  const [formData, setFormData] = useState<Partial<Resource>>({ ammount: 0 });
  const [product, setProduct] = useState<Product | null>(null);
  const [addRemind, setAddRemind] = useState<boolean>(false);

  // Inicjalizacja danych przy otwarciu modala
  useEffect(() => {
    if (visible) {
      if (isEditMode && resource) {
        setFormData(resource);
        setProduct(resource.product);
        setAddRemind(!!resource.remind);
      } else {
        // Picker pokazuje dzisiejszą datę – musi ona faktycznie trafić do formularza
        setFormData({
          ammount: initialAmmount,
          expiration: formatDateToSave(new Date()),
          placement, // domyślnie aktywna zakładka
        });
        setProduct(initialProduct);
        setAddRemind(false);
      }
    }
  }, [
    visible,
    resource,
    isEditMode,
    placement,
    initialProduct,
    initialAmmount,
  ]);

  // Włączenie przypomnienia: prosimy o uprawnienia dopiero tutaj
  const handleToggleRemind = async (value: boolean) => {
    if (value && !(await requestNotificationPermissions())) {
      setAddRemind(false);
      return;
    }
    // Bez domyślnej daty picker pokazywałby „teraz”, a do zapisu nic by nie trafiło
    if (value && !formData.remind) {
      setFormData((f) => ({ ...f, remind: defaultRemindDate(f.expiration) }));
    }
    setAddRemind(value);
  };

  const handleSave = async () => {
    // WALIDACJA
    if (!product) {
      Alert.alert("Błąd", "Wybierz produkt z listy.");
      return;
    }
    if (!formData.ammount || formData.ammount <= 0) {
      Alert.alert("Błąd", "Ilość musi być większa niż 0.");
      return;
    }
    if (!formData.expiration) {
      Alert.alert("Błąd", "Wybierz datę ważności.");
      return;
    }
    if (addRemind) {
      if (!formData.remind) {
        Alert.alert("Błąd", "Wybierz datę przypomnienia.");
        return;
      }
      // Stare przypomnienie z przeszłości przy edycji nie blokuje zapisu
      const remindChanged = formData.remind !== resource?.remind;
      if (remindChanged && !moment(formData.remind).isAfter(moment())) {
        Alert.alert("Błąd", "Data przypomnienia musi być w przyszłości.");
        return;
      }
    }
    const remindText = formData.remind_text?.trim() || undefined;

    // Powiadomienie o końcu ważności planujemy przy każdym zapisie – bez
    // uprawnień by nie zadziałało, więc pytamy (bez alertu, odmowa nie blokuje)
    const expiresInFuture =
      !!formData.expiration && moment(formData.expiration).isAfter(moment());
    if (expiresInFuture && !(await hasNotificationPermission())) {
      await requestNotificationPermissions(false);
    }

    if (isEditMode && onSaveEdit && resource) {
      onSaveEdit({
        ...resource,
        ...formData,
        remind: addRemind ? formData.remind : undefined,
        remind_text: addRemind ? remindText : undefined,
      } as Resource);
    } else if (!isEditMode && onSaveAdd) {
      // Modal zamyka rodzic po udanym zapisie
      onSaveAdd({
        placement: formData.placement ?? placement,
        product: product,
        ammount: formData.ammount,
        expiration: formData.expiration,
        comment: formData.comment ?? "",
        remind: addRemind ? formData.remind : undefined,
        remind_text: addRemind ? remindText : undefined,
      });
    }
  };

  const handleDelete = () => {
    Alert.alert("Potwierdzenie", "Czy na pewno chcesz usunąć ten zapas?", [
      { text: "Anuluj", style: "cancel" },
      {
        text: "Usuń",
        style: "destructive",
        onPress: () => resource && onDelete && onDelete(resource.id),
      },
    ]);
  };

  const footer = (
    <>
      {isEditMode && (
        <AppButton
          variant="danger"
          icon="trash-outline"
          onPress={handleDelete}
          accessibilityLabel="Usuń zapas"
        />
      )}
      <AppButton
        variant="secondary"
        title="Anuluj"
        onPress={close}
        style={styles.wideButton}
      />
      <AppButton
        title="Zapisz"
        onPress={handleSave}
        style={styles.wideButton}
      />
    </>
  );

  return (
    <AppModal
      visible={visible}
      onClose={close}
      title={isEditMode ? `Edytuj: ${product?.name ?? ""}` : "Nowy zapas"}
      footer={footer}
    >
      {!isEditMode && (
        <ProductPicker
          selectedProduct={product}
          onSelect={(p) => setProduct(p)}
        />
      )}

      <FormField
        label="Ilość"
        placeholder="Ilość (np. 1)"
        keyboardType="number-pad"
        value={
          formData.ammount?.toString() === "0"
            ? ""
            : formData.ammount?.toString()
        }
        onChangeText={(e) =>
          setFormData({
            ...formData,
            ammount: validateNumericInput(e, false, 1000).value,
          })
        }
      />

      <PlacementChips
        value={formData.placement ?? placement}
        onChange={(p) => setFormData((f) => ({ ...f, placement: p }))}
      />

      <AppDateTimePicker
        mode="date"
        onChange={(e) =>
          setFormData({ ...formData, expiration: formatDateToSave(e) })
        }
        value={
          formData.expiration
            ? moment(formData.expiration).toDate()
            : new Date()
        }
        label="Data ważności"
      />

      <FormField
        label="Notatka"
        placeholder="Dodatkowe informacje..."
        multiline
        style={styles.multiline}
        value={formData.comment ?? ""}
        onChangeText={(e) => setFormData({ ...formData, comment: e })}
      />

      <View style={styles.row}>
        <Text style={styles.labelS}>Dodaj powiadomienie:</Text>
        <Switch
          value={addRemind}
          onValueChange={handleToggleRemind}
          trackColor={{ false: colors.border, true: colors.primaryLight }}
          thumbColor={addRemind ? colors.primary : colors.textDisabled}
        />
      </View>

      {addRemind && (
        <View>
          <AppDateTimePicker
            mode="datetime"
            onChange={(e) =>
              setFormData({
                ...formData,
                remind: formatDateToSave(e, true),
              })
            }
            value={
              formData.remind ? moment(formData.remind).toDate() : new Date()
            }
            label="Kiedy przypomnieć?"
          />
          <FormField
            label="Tekst powiadomienia (opcjonalnie)"
            placeholder={`Domyślnie: Czas zużyć: ${product?.name ?? "produkt"}`}
            value={formData.remind_text ?? ""}
            onChangeText={(e) => setFormData({ ...formData, remind_text: e })}
          />
        </View>
      )}
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    multiline: { height: 60, textAlignVertical: "top" },
    labelS: { fontSize: 16, fontWeight: "600", color: colors.textSecondary },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginVertical: 10,
    },
    wideButton: { flex: 2 },
  }),
);
