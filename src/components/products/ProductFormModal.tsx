import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { makeStyles, radius, spacing } from "../../constants/theme";
import { Product } from "../../db/dbTypes";
import {
  addProduct,
  ProductSaveError,
  updateProduct,
} from "../../db/productService";
import AppButton from "../reusable/AppButton";
import AppModal from "../reusable/AppModal";
import FormField from "../reusable/FormField";

const UNITS = ["szt.", "g", "kg", "ml", "l"];

/** Zostawia cyfry i jeden przecinek dziesiętny (kropka zamieniana na przecinek). */
const sanitizeSize = (text: string) => {
  const [int, ...rest] = text.replace(/\./g, ",").replace(/[^\d,]/g, "").split(",");
  return rest.length ? `${int},${rest.join("")}` : int;
};

/** "" / "0" → undefined (NULL w bazie), "0,5" → 0.5 */
const parseSize = (text: string): number | undefined => {
  const value = parseFloat(text.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : undefined;
};

const ERRORS: Record<ProductSaveError, string> = {
  empty: "Podaj nazwę produktu.",
  duplicate: "Produkt o tej nazwie już istnieje.",
};

type Props = {
  visible: boolean;
  /** Edytowany produkt; `null` = tryb dodawania. */
  product: Product | null;
  /** Nazwa wstępnie wpisana w trybie dodawania (np. tekst wyszukiwania). */
  initialName?: string;
  onClose: () => void;
  onSaved: () => void;
  /** Tylko w trybie edycji – przycisk kosza w stopce. */
  onDelete?: (p: Product) => void;
};

export default function ProductFormModal({
  visible,
  product,
  initialName = "",
  onClose,
  onSaved,
  onDelete,
}: Props) {
  const db = useSQLiteContext();
  const styles = useStyles();
  const isEdit = product !== null;

  const [name, setName] = useState("");
  // Wielkość trzymana jako tekst – pozwala wyczyścić pole i wpisać „0,5”
  const [size, setSize] = useState("");
  const [unit, setUnit] = useState("");
  const [nameError, setNameError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setName(product?.name ?? initialName);
    setSize(product?.size != null ? String(product.size).replace(".", ",") : "");
    setUnit(product?.unit ?? "");
    setNameError(undefined);
  }, [visible, product, initialName]);

  const handleSave = async () => {
    const data = {
      name,
      size: parseSize(size),
      unit: unit.trim() || undefined,
    };
    setSaving(true);
    try {
      const result = isEdit
        ? await updateProduct(db, { ...data, id: product.id })
        : await addProduct(db, data);
      if (result.ok) {
        onSaved();
      } else {
        setNameError(ERRORS[result.error]);
      }
    } catch {
      Alert.alert("Błąd", "Nie udało się zapisać produktu.");
    } finally {
      setSaving(false);
    }
  };

  const footer = (
    <>
      {isEdit && onDelete && (
        <AppButton
          variant="danger"
          icon="trash-outline"
          onPress={() => onDelete(product)}
          accessibilityLabel="Usuń produkt"
        />
      )}
      <AppButton
        variant="secondary"
        title="Anuluj"
        onPress={onClose}
        style={styles.wideButton}
      />
      <AppButton
        title={isEdit ? "Zapisz" : "Utwórz"}
        onPress={handleSave}
        loading={saving}
        style={styles.wideButton}
      />
    </>
  );

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={isEdit ? "Edytuj produkt" : "Nowy produkt"}
      footer={footer}
    >
      <FormField
        label="Nazwa"
        placeholder="np. Ryż"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setNameError(undefined);
        }}
        error={nameError}
      />
      <FormField
        label="Wielkość (opcjonalnie)"
        placeholder="np. 0,5"
        keyboardType="decimal-pad"
        value={size}
        onChangeText={(t) => setSize(sanitizeSize(t))}
      />
      <Text style={styles.label}>Jednostka</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {UNITS.map((u) => {
          const selected = unit.trim() === u;
          return (
            <TouchableOpacity
              key={u}
              style={[styles.chip, selected && styles.chipSelected]}
              onPress={() => setUnit(selected ? "" : u)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
            >
              <Text
                style={[styles.chipText, selected && styles.chipTextSelected]}
              >
                {u}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <FormField
        label="Inna jednostka"
        placeholder="np. opak., tabl."
        value={UNITS.includes(unit.trim()) ? "" : unit}
        onChangeText={setUnit}
      />
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
      marginTop: 5,
    },
    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginTop: 6,
      marginBottom: spacing.md,
    },
    chip: {
      paddingHorizontal: spacing.md,
      paddingVertical: 6,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
    },
    chipSelected: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
    chipTextSelected: { color: colors.onPrimary },
    wideButton: { flex: 2 },
  }),
);
