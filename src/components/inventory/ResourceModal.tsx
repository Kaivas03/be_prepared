import moment from "moment";
import React, { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { makeStyles, spacing, useTheme } from "../../constants/theme";
import {
  formatDateToSave,
  hasExpiration,
  parseDate,
  validateNumericInput,
} from "../../constants/utils";
import { NO_EXPIRATION, Placement, Product, Resource } from "../../db/dbTypes";
import {
  EXP_REMIND_HOUR,
  expirationReminderDate,
  hasNotificationPermission,
  requestNotificationPermissions,
} from "../../services/notificationService";
import AppButton from "../reusable/AppButton";
import AppDateTimePicker from "../reusable/AppDateTimePicker";
import AppModal from "../reusable/AppModal";
import ChoiceChips, { ChipOption } from "../reusable/ChoiceChips";
import FormField from "../reusable/FormField";
import PlacementChips from "../reusable/PlacementChips";
import ProductPicker from "../reusable/ProductSelect";

/** Domyślne wyprzedzenie przypomnienia o ważności przy dodawaniu (dni). */
const DEFAULT_EXP_REMIND_DAYS = 30;
/** Domyślna godzina przypomnienia o planowanym zużyciu. */
const DEFAULT_USE_BY_TIME = "18:00";

const today = () => moment().startOf("day");

/** Skróty ważności liczone od dziś. */
const EXPIRATION_SHORTCUTS: (ChipOption<string> & {
  amount: number;
  unit: "months" | "years";
})[] = [
  { value: "6m", label: "+6 mies.", amount: 6, unit: "months" },
  { value: "1y", label: "+1 rok", amount: 1, unit: "years" },
  { value: "2y", label: "+2 lata", amount: 2, unit: "years" },
];
const shortcutDate = (s: (typeof EXPIRATION_SHORTCUTS)[number]) =>
  formatDateToSave(today().add(s.amount, s.unit).toDate());

/** Wyprzedzenie przypomnienia o ważności; `null` = bez przypomnienia. */
const EXP_REMIND_OPTIONS: ChipOption<number | null>[] = [
  { value: null, label: "Nie" },
  { value: 1, label: "1 dzień" },
  { value: 7, label: "7 dni" },
  { value: 30, label: "30 dni" },
];

/**
 * Domyślna data zużycia: 7 dni przed końcem ważności, nie wcześniej niż dziś;
 * jeśli wypada dziś, a godzina przypomnienia już minęła – jutro.
 */
const defaultUseBy = (expiration?: string): string => {
  let date =
    expiration && hasExpiration(expiration)
      ? moment(expiration, "YYYY-MM-DD").subtract(7, "days")
      : today();
  if (date.isBefore(today())) date = today();
  const [h, m] = DEFAULT_USE_BY_TIME.split(":").map(Number);
  if (
    date.isSame(today(), "day") &&
    !moment().isBefore(moment().hour(h).minute(m))
  ) {
    date = today().add(1, "day");
  }
  return formatDateToSave(date.toDate());
};

const remindAt = (useBy: string, time: string) => `${useBy}T${time}`;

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

  const [product, setProduct] = useState<Product | null>(null);
  const [ammount, setAmmount] = useState(0);
  const [location, setLocation] = useState<Placement>(placement);
  const [expiration, setExpiration] = useState(formatDateToSave(new Date()));
  const [expRemindDays, setExpRemindDays] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  // Planowane zużycie
  const [useByEnabled, setUseByEnabled] = useState(false);
  const [useBy, setUseBy] = useState(formatDateToSave(new Date()));
  const [remindEnabled, setRemindEnabled] = useState(false);
  const [remindTime, setRemindTime] = useState(DEFAULT_USE_BY_TIME);
  const [remindText, setRemindText] = useState("");
  // Termin i przypomnienie sprzed włączenia „bez terminu” – do przywrócenia
  const stashedExpiration = useRef<{
    date: string;
    remind: number | null;
  } | null>(null);
  const noExpiration = !hasExpiration(expiration);

  // Inicjalizacja danych przy otwarciu modala
  useEffect(() => {
    if (!visible) return;
    stashedExpiration.current = null;
    if (isEditMode && resource) {
      setProduct(resource.product);
      setAmmount(resource.ammount);
      setLocation(resource.placement);
      setExpiration(resource.expiration);
      setExpRemindDays(resource.exp_remind_days ?? null);
      setComment(resource.comment ?? "");
      // Stare przypomnienie bez daty zużycia (sprzed v4) – pokazujemy je
      // jako przypomnienie w dniu zużycia; zapis uzupełni `use_by`
      const remind = resource.remind ? moment(resource.remind) : null;
      setUseByEnabled(!!resource.use_by || !!remind);
      setUseBy(
        resource.use_by ??
          (remind
            ? remind.format("YYYY-MM-DD")
            : defaultUseBy(resource.expiration)),
      );
      setRemindEnabled(!!remind);
      setRemindTime(remind ? remind.format("HH:mm") : DEFAULT_USE_BY_TIME);
      setRemindText(resource.remind_text ?? "");
    } else {
      // Wartości domyślne faktycznie trafiają do stanu (nie tylko do pickera)
      setProduct(initialProduct);
      setAmmount(initialAmmount);
      setLocation(placement); // domyślnie aktywna zakładka
      setExpiration(shortcutDate(EXPIRATION_SHORTCUTS[1])); // dziś + 1 rok
      setExpRemindDays(DEFAULT_EXP_REMIND_DAYS);
      setComment("");
      setUseByEnabled(false);
      setUseBy(formatDateToSave(new Date()));
      setRemindEnabled(false);
      setRemindTime(DEFAULT_USE_BY_TIME);
      setRemindText("");
    }
  }, [
    visible,
    resource,
    isEditMode,
    placement,
    initialProduct,
    initialAmmount,
  ]);

  const handleToggleNoExpiration = (value: boolean) => {
    if (value) {
      stashedExpiration.current = { date: expiration, remind: expRemindDays };
      setExpiration(NO_EXPIRATION);
      setExpRemindDays(null); // bez terminu nie ma o czym przypominać
    } else {
      const stash = stashedExpiration.current;
      setExpiration(stash?.date ?? shortcutDate(EXPIRATION_SHORTCUTS[1]));
      setExpRemindDays(stash ? stash.remind : DEFAULT_EXP_REMIND_DAYS);
    }
  };

  // Uprawnienia do powiadomień prosimy dopiero przy włączaniu przypomnienia
  const handleExpRemindChange = async (days: number | null) => {
    if (days !== null && !(await requestNotificationPermissions())) return;
    setExpRemindDays(days);
  };

  const handleToggleUseBy = async (value: boolean) => {
    if (value) {
      setUseBy(defaultUseBy(expiration));
      setRemindTime(DEFAULT_USE_BY_TIME);
      setUseByEnabled(true);
      // Przypomnienie w dniu zużycia domyślnie włączone (o ile są uprawnienia)
      setRemindEnabled(await requestNotificationPermissions());
    } else {
      setUseByEnabled(false);
    }
  };

  const handleToggleRemind = async (value: boolean) => {
    if (value && !(await requestNotificationPermissions())) return;
    setRemindEnabled(value);
  };

  const remind = remindAt(useBy, remindTime);
  const expRemindDate =
    expRemindDays !== null
      ? expirationReminderDate(expiration, expRemindDays)
      : null;
  const expRemindPassed = !!expRemindDate && expRemindDate <= new Date();

  const submit = async () => {
    if (!product) return;
    const hasRemind = useByEnabled && remindEnabled;

    // Przypomnienie o ważności przy dodawaniu jest włączone domyślnie (bez
    // akcji użytkownika) – pytamy o uprawnienia bez alertu, odmowa nie blokuje
    if (
      expRemindDate &&
      !expRemindPassed &&
      !(await hasNotificationPermission())
    ) {
      await requestNotificationPermissions(false);
    }

    const data: Omit<Resource, "id"> = {
      product,
      placement: location,
      ammount,
      expiration,
      exp_remind_days: expRemindDays ?? undefined,
      use_by: useByEnabled ? useBy : undefined,
      remind: hasRemind ? remind : undefined,
      remind_text: hasRemind ? remindText.trim() || undefined : undefined,
      comment: comment.trim() || undefined,
    };

    // Modal zamyka rodzic po udanym zapisie
    if (isEditMode && onSaveEdit && resource) {
      onSaveEdit({ ...data, id: resource.id });
    } else if (!isEditMode && onSaveAdd) {
      onSaveAdd(data);
    }
  };

  const handleSave = () => {
    // WALIDACJA
    if (!product) {
      Alert.alert("Błąd", "Wybierz produkt z listy.");
      return;
    }
    if (ammount <= 0) {
      Alert.alert("Błąd", "Ilość musi być większa niż 0.");
      return;
    }
    if (useByEnabled && remindEnabled) {
      // Stare przypomnienie z przeszłości przy edycji nie blokuje zapisu
      const remindChanged = remind !== resource?.remind;
      if (remindChanged && !moment(remind).isAfter(moment())) {
        Alert.alert("Błąd", "Przypomnienie o zużyciu musi być w przyszłości.");
        return;
      }
    }
    if (useByEnabled && useBy > expiration) {
      Alert.alert(
        "Data zużycia po terminie",
        `Planujesz zużyć produkt ${parseDate(useBy)}, a termin ważności mija ${parseDate(expiration)}.`,
        [
          { text: "Popraw", style: "cancel" },
          { text: "Zapisz mimo to", onPress: submit },
        ],
      );
      return;
    }
    submit();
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

  const switchColors = {
    trackColor: { false: colors.border, true: colors.primaryLight },
  };
  const useByMin = moment.min(today(), moment(useBy, "YYYY-MM-DD")).toDate();
  const selectedShortcut = EXPIRATION_SHORTCUTS.find(
    (s) => shortcutDate(s) === expiration,
  )?.value;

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
        value={ammount === 0 ? "" : ammount.toString()}
        onChangeText={(e) =>
          setAmmount(validateNumericInput(e, false, 1000).value)
        }
      />

      <PlacementChips value={location} onChange={setLocation} />

      {/* TERMIN WAŻNOŚCI */}
      <Text style={styles.sectionTitle}>Termin ważności</Text>
      <View style={[styles.row, styles.rowTight]}>
        <Text style={[styles.labelS, styles.rowLabel]}>
          Bez terminu (np. latarka, dokumenty)
        </Text>
        <Switch
          value={noExpiration}
          onValueChange={handleToggleNoExpiration}
          {...switchColors}
          thumbColor={noExpiration ? colors.primary : colors.textDisabled}
          accessibilityLabel="Bez terminu ważności"
        />
      </View>
      {!noExpiration && (
        <>
          <AppDateTimePicker
            mode="date"
            label="Data"
            value={moment(expiration, "YYYY-MM-DD").toDate()}
            onChange={(d) => setExpiration(formatDateToSave(d))}
          />
          <ChoiceChips
            options={EXPIRATION_SHORTCUTS}
            value={selectedShortcut}
            onChange={(v) => {
              const s = EXPIRATION_SHORTCUTS.find((x) => x.value === v);
              if (s) setExpiration(shortcutDate(s));
            }}
          />
          <ChoiceChips
            label="Przypomnij przed terminem"
            options={EXP_REMIND_OPTIONS}
            value={expRemindDays}
            onChange={handleExpRemindChange}
          />
        </>
      )}
      {expRemindDate && (
        <Text style={[styles.hint, expRemindPassed && styles.hintWarning]}>
          {expRemindPassed
            ? "Termin przypomnienia już minął – powiadomienie nie zostanie wysłane."
            : `Powiadomienie ${parseDate(expRemindDate)} o ${EXP_REMIND_HOUR}:00.`}
        </Text>
      )}

      {/* PLANOWANE ZUŻYCIE */}
      <View style={[styles.row, styles.sectionRow]}>
        <Text style={styles.sectionTitleInline}>Planuję zużyć</Text>
        <Switch
          value={useByEnabled}
          onValueChange={handleToggleUseBy}
          {...switchColors}
          thumbColor={useByEnabled ? colors.primary : colors.textDisabled}
          accessibilityLabel="Ustaw datę zużycia"
        />
      </View>

      {useByEnabled && (
        <View>
          <AppDateTimePicker
            mode="date"
            label="Data zużycia"
            value={moment(useBy, "YYYY-MM-DD").toDate()}
            minimumDate={useByMin}
            onChange={(d) => setUseBy(formatDateToSave(d))}
          />
          <View style={styles.row}>
            <Text style={styles.labelS}>Przypomnienie w dniu zużycia</Text>
            <Switch
              value={remindEnabled}
              onValueChange={handleToggleRemind}
              {...switchColors}
              thumbColor={remindEnabled ? colors.primary : colors.textDisabled}
            />
          </View>
          {remindEnabled && (
            <>
              <AppDateTimePicker
                mode="time"
                label="Godzina"
                value={moment(remind, "YYYY-MM-DDTHH:mm").toDate()}
                onChange={(d) => setRemindTime(moment(d).format("HH:mm"))}
              />
              <FormField
                label="Notatka (treść przypomnienia)"
                placeholder={`np. „ugotować z warzywami”. Domyślnie: Czas zużyć: ${product?.name ?? "produkt"}`}
                value={remindText}
                onChangeText={setRemindText}
              />
            </>
          )}
        </View>
      )}

      <View style={styles.divider} />

      <FormField
        label="Komentarz"
        placeholder="Dodatkowe informacje..."
        multiline
        style={styles.multiline}
        value={comment}
        onChangeText={setComment}
      />
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    multiline: { height: 60, textAlignVertical: "top" },
    sectionTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    sectionTitleInline: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
    },
    sectionRow: {
      paddingTop: spacing.md,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    labelS: { fontSize: 14, fontWeight: "600", color: colors.textSecondary },
    hint: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: -spacing.sm,
      marginBottom: spacing.md,
    },
    hintWarning: { color: colors.warning },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginVertical: 10,
    },
    rowTight: { marginTop: 0 },
    rowLabel: { flex: 1, marginRight: spacing.sm },
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: spacing.md,
    },
    wideButton: { flex: 2 },
  }),
);
