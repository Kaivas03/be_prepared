import { Ionicons } from "@expo/vector-icons";
import { useSQLiteContext } from "expo-sqlite";
import Storage from "expo-sqlite/kv-store";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { makeStyles, spacing, useTheme } from "../../constants/theme";
import { placementMap } from "../../db/dbTypes";
import { refreshNotifications } from "../../db/resourceService";
import {
  hasNotificationPermission,
  requestNotificationPermissions,
} from "../../services/notificationService";
import AppButton from "./AppButton";
import AppModal from "./AppModal";

// Flaga w magazynie klucz-wartość (jak motyw) – bez migracji `prepper.db`
const ONBOARDING_SEEN_KEY = "onboardingSeen";

/** Czy samouczek był już pokazany (zamknięty lub ukończony). */
export const getOnboardingSeen = (): boolean => {
  try {
    return Storage.getItemSync(ONBOARDING_SEEN_KEY) === "1";
  } catch {
    return false;
  }
};

const setOnboardingSeen = () => {
  try {
    Storage.setItemSync(ONBOARDING_SEEN_KEY, "1");
  } catch {
    // brak zapisu = samouczek pojawi się ponownie przy kolejnym starcie
  }
};

type Step = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  text: string;
  /** Krok z przyciskiem włączenia powiadomień. */
  notifications?: boolean;
};

const steps: Step[] = [
  {
    icon: "shield-checkmark-outline",
    title: "Bądź przygotowany",
    text:
      "Aplikacja pomaga przygotować dom na sytuację kryzysową – przerwę w dostawie prądu lub wody, ewakuację czy chorobę. " +
      "Zapiszesz w niej domowe zapasy, sprawdzisz, czego brakuje, i nie przegapisz końca ich ważności. " +
      "Wszystkie dane zostają na tym telefonie.",
  },
  {
    icon: "pricetags-outline",
    title: "Produkty i zapasy",
    text:
      "Produkt to pozycja słownika, np. „Woda w butelce 1,5 l” – słownik otworzysz ikoną etykiety w lewym górnym rogu. " +
      "Zapas to to, co faktycznie masz w domu: produkt, ilość, termin ważności i miejsce. " +
      "Zapasy dodasz w zakładce Zapasy przyciskiem +.",
  },
  {
    icon: "cube-outline",
    title: "Trzy miejsca",
    text:
      `Zapasy dzielisz na: ${placementMap.WAREHOUSE} (domowy magazyn), ${placementMap.MEDKIT} i ${placementMap.BACKPACK}. ` +
      "Dla produktów bez terminu ważności (latarka, nóż, dokumenty) zaznacz „bez terminu”.",
  },
  {
    icon: "list-outline",
    title: "Checklisty",
    text:
      "Checklista mówi, ile czego powinno być w danym miejscu. " +
      "Zacznij od gotowego szablonu (np. plecak ewakuacyjny na 72 h) dla liczby osób w domu i dopasuj go do siebie. " +
      "Postęp liczony jest z ważnych zapasów – przeterminowane się nie liczą.",
  },
  {
    icon: "cart-outline",
    title: "Zakupy i Pulpit",
    text:
      "Lista zakupów sama zbiera braki z checklist i zużyte zapasy. " +
      "Na Pulpicie widzisz, co niedługo traci ważność, co planujesz zużyć i jak idą checklisty.",
  },
  {
    icon: "notifications-outline",
    title: "Powiadomienia",
    text:
      "Przypomnimy o końcu ważności zapasu (domyślnie 30 dni przed terminem, o 9:00) i o planowanym zużyciu, " +
      "a w niedzielę wyślemy podsumowanie. Ustawienia znajdziesz pod ikoną dzwonka u góry ekranu.",
    notifications: true,
  },
];

type Props = {
  visible: boolean;
  onClose: () => void;
};

/** Wprowadzenie do aplikacji – przy pierwszym uruchomieniu i z ikony pomocy. */
export default function OnboardingModal({ visible, onClose }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [index, setIndex] = useState(0);
  const [permitted, setPermitted] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setIndex(0);
    hasNotificationPermission().then(setPermitted);
  }, [visible]);

  const step = steps[index];
  const isLast = index === steps.length - 1;

  const close = () => {
    setOnboardingSeen();
    onClose();
  };

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermissions();
    setPermitted(granted);
    if (granted) refreshNotifications(db, true);
  };

  return (
    <AppModal
      visible={visible}
      onClose={close}
      title={step.title}
      footer={
        <>
          {index > 0 ? (
            <AppButton
              title="Wstecz"
              variant="secondary"
              onPress={() => setIndex(index - 1)}
            />
          ) : (
            <AppButton title="Pomiń" variant="secondary" onPress={close} />
          )}
          <AppButton
            title={isLast ? "Zaczynamy" : "Dalej"}
            onPress={isLast ? close : () => setIndex(index + 1)}
          />
        </>
      }
    >
      <View style={styles.iconWrap}>
        <Ionicons name={step.icon} size={56} color={colors.primary} />
      </View>
      <Text style={styles.text}>{step.text}</Text>

      {step.notifications ? (
        permitted ? (
          <Text style={styles.enabled}>Powiadomienia są włączone.</Text>
        ) : (
          <AppButton
            title="Włącz powiadomienia"
            icon="notifications-outline"
            onPress={handleEnableNotifications}
            style={styles.notifyButton}
          />
        )
      ) : null}

      <View
        style={styles.dots}
        accessibilityLabel={`Krok ${index + 1} z ${steps.length}`}
      >
        {steps.map((s, i) => (
          <View
            key={s.title}
            style={[
              styles.dot,
              { backgroundColor: i === index ? colors.primary : colors.track },
            ]}
          />
        ))}
      </View>
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    iconWrap: { alignItems: "center", marginBottom: spacing.lg },
    text: {
      fontSize: 15,
      lineHeight: 22,
      color: colors.textSecondary,
      textAlign: "center",
    },
    enabled: {
      marginTop: spacing.lg,
      fontSize: 14,
      color: colors.success,
      textAlign: "center",
    },
    notifyButton: { flex: 0, marginTop: spacing.lg },
    dots: {
      flexDirection: "row",
      justifyContent: "center",
      gap: spacing.sm,
      marginTop: spacing.xl,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
  }),
);
