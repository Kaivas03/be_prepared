import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import React, { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  ChecklistTemplate,
  checklistTemplates,
  templateAmount,
} from "../../constants/checklistTemplates";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import { formatQuantity, pluralPl } from "../../constants/utils";
import { placementMap } from "../../db/dbTypes";
import { fetchProductsByName, normalizeName } from "../../db/productService";
import AppButton from "../reusable/AppButton";
import AppModal from "../reusable/AppModal";
import CivilDefenseGuide from "./CivilDefenseGuide";

const MIN_PEOPLE = 1;
const MAX_PEOPLE = 20;

type Props = {
  visible: boolean;
  onClose: () => void;
  onCreate: (template: ChecklistTemplate, people: number) => void;
  /** Trwa tworzenie checklisty (blokada podwójnego kliknięcia). */
  saving?: boolean;
};

/** Wybór szablonu checklisty i liczby osób w gospodarstwie. */
export default function ChecklistTemplateModal({
  visible,
  onClose,
  onCreate,
  saving = false,
}: Props) {
  const db = useSQLiteContext();
  const styles = useStyles();
  const { colors } = useTheme();
  const [selected, setSelected] = useState<ChecklistTemplate>(
    checklistTemplates[0],
  );
  const [people, setPeople] = useState(1);
  const [known, setKnown] = useState<Set<string>>(new Set());

  // Słownik – żeby pokazać, które produkty zostaną do niego dodane
  useEffect(() => {
    if (!visible) return;
    fetchProductsByName(db, "", (p) =>
      setKnown(new Set(p.map((x) => normalizeName(x.name)))),
    ).catch(() => setKnown(new Set()));
  }, [visible, db]);

  const newCount = useMemo(
    () =>
      selected.items.filter((i) => !known.has(normalizeName(i.name))).length,
    [selected, known],
  );

  const changePeople = (delta: number) =>
    setPeople((p) => Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, p + delta)));

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Checklista z szablonu"
      footer={
        <>
          <AppButton variant="secondary" title="Anuluj" onPress={onClose} />
          <AppButton
            title="Utwórz"
            onPress={() => onCreate(selected, people)}
            loading={saving}
          />
        </>
      }
    >
      <CivilDefenseGuide />

      <View style={styles.templates}>
        {checklistTemplates.map((t) => {
          const active = t.id === selected.id;
          return (
            <Pressable
              key={t.id}
              style={[styles.template, active && styles.templateActive]}
              onPress={() => setSelected(t)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
            >
              <Text style={styles.templateName}>{t.name}</Text>
              <Text style={styles.templateMeta}>
                {placementMap[t.placement]} · {t.items.length}{" "}
                {pluralPl(t.items.length, "pozycja", "pozycje", "pozycji")}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.description}>{selected.description}</Text>

      <View style={styles.peopleRow}>
        <Text style={styles.label}>Liczba osób</Text>
        <View style={styles.stepper}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => changePeople(-1)}
            disabled={people <= MIN_PEOPLE}
            accessibilityLabel="Mniej osób"
          >
            <Ionicons
              name="remove"
              size={20}
              color={people <= MIN_PEOPLE ? colors.textDisabled : colors.text}
            />
          </TouchableOpacity>
          <Text style={styles.peopleValue}>{people}</Text>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => changePeople(1)}
            disabled={people >= MAX_PEOPLE}
            accessibilityLabel="Więcej osób"
          >
            <Ionicons
              name="add"
              size={20}
              color={people >= MAX_PEOPLE ? colors.textDisabled : colors.text}
            />
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.label}>Pozycje</Text>
      {selected.items.map((i) => {
        const isNew = !known.has(normalizeName(i.name));
        return (
          <View key={i.name} style={styles.item}>
            <Text style={styles.itemName} numberOfLines={2}>
              {i.name}
              {isNew ? <Text style={styles.newTag}> · nowy</Text> : null}
            </Text>
            <Text style={styles.itemAmount}>
              {formatQuantity(templateAmount(i, people), i)}
            </Text>
          </View>
        );
      })}
      {newCount > 0 && (
        <Text style={styles.hint}>
          {newCount}{" "}
          {pluralPl(
            newCount,
            "nowy produkt trafi",
            "nowe produkty trafią",
            "nowych produktów trafi",
          )}{" "}
          do słownika. Ilości możesz potem zmienić na liście.
        </Text>
      )}
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    templates: { gap: spacing.sm },
    template: {
      padding: spacing.md,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    templateActive: { borderColor: colors.primary, borderWidth: 2 },
    templateName: { fontSize: 15, fontWeight: "700", color: colors.text },
    templateMeta: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
    description: {
      fontSize: 13,
      color: colors.textSecondary,
      marginTop: spacing.md,
    },
    peopleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginVertical: spacing.md,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
      marginBottom: spacing.xs,
    },
    stepper: { flexDirection: "row", alignItems: "center", gap: spacing.md },
    stepBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
      alignItems: "center",
      justifyContent: "center",
    },
    peopleValue: {
      minWidth: 24,
      textAlign: "center",
      fontSize: 18,
      fontWeight: "700",
      color: colors.text,
    },
    item: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: spacing.sm,
      paddingVertical: 6,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    itemName: { flex: 1, fontSize: 14, color: colors.text },
    newTag: { fontSize: 12, color: colors.textMuted },
    itemAmount: { fontSize: 14, fontWeight: "600", color: colors.textMuted },
    hint: { fontSize: 12, color: colors.textMuted, marginTop: spacing.md },
  }),
);
