import React, { useEffect, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { makeStyles } from "../../constants/theme";
import { validateNumericInput } from "../../constants/utils";
import { ChecklistItemWithStock, Product } from "../../db/dbTypes";
import AppButton from "../reusable/AppButton";
import AppModal from "../reusable/AppModal";
import FormField from "../reusable/FormField";
import ProductPicker from "../reusable/ProductSelect";

type Props = {
  visible: boolean;
  onClose: () => void;
  /** `null` = nowa pozycja. */
  item: ChecklistItemWithStock | null;
  /** Produkty już obecne na liście (blokada duplikatów przy dodawaniu). */
  existingProductIds: number[];
  onSave: (product: Product, ammount: number) => void;
  onDelete: (item: ChecklistItemWithStock) => void;
};

export default function ChecklistItemModal({
  visible,
  onClose,
  item,
  existingProductIds,
  onSave,
  onDelete,
}: Props) {
  const styles = useStyles();
  const [product, setProduct] = useState<Product | null>(null);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (visible) {
      setProduct(item?.product ?? null);
      setAmount(item ? item.ammount.toString() : "1");
    }
  }, [visible, item]);

  const handleSave = () => {
    if (!product) {
      Alert.alert("Błąd", "Wybierz produkt z listy.");
      return;
    }
    if (!item && existingProductIds.includes(product.id)) {
      Alert.alert(
        "Błąd",
        "Ten produkt jest już na liście – zmień jego ilość zamiast dodawać ponownie.",
      );
      return;
    }
    const { value, isValid } = validateNumericInput(amount, false, 100000);
    if (!isValid || value <= 0) {
      Alert.alert("Błąd", "Ilość musi być większa niż 0.");
      return;
    }
    onSave(product, value);
  };

  // Ilość liczona jak w zapasach – w sztukach (opakowaniach) produktu
  const unit =
    product?.size && product.unit
      ? ` (szt. po ${product.size.toString().replace(".", ",")} ${product.unit})`
      : "";

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={item ? `Edytuj: ${item.product.name}` : "Dodaj produkt do listy"}
      footer={
        <>
          {item && (
            <AppButton
              variant="danger"
              icon="trash-outline"
              onPress={() => onDelete(item)}
              accessibilityLabel="Usuń z listy"
            />
          )}
          <AppButton
            variant="secondary"
            title="Anuluj"
            onPress={onClose}
            style={styles.wideButton}
          />
          <AppButton
            title="Zapisz"
            onPress={handleSave}
            style={styles.wideButton}
          />
        </>
      }
    >
      {!item && <ProductPicker selectedProduct={product} onSelect={setProduct} />}
      <FormField
        label={`Wymagana ilość${unit}`}
        placeholder="np. 3"
        keyboardType="number-pad"
        value={amount}
        onChangeText={(t) => setAmount(validateNumericInput(t, false, 100000).display)}
      />
    </AppModal>
  );
}

const useStyles = makeStyles(() =>
  StyleSheet.create({
    wideButton: { flex: 2 },
  }),
);
