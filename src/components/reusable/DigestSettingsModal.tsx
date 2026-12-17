import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { makeStyles, radius, spacing } from "../../constants/theme";
import { pluralPl } from "../../constants/utils";
import { refreshNotifications } from "../../db/resourceService";
import {
  countScheduledNotifications,
  DIGEST_HOUR,
  DigestFrequency,
  digestFrequencies,
  getDigestFrequency,
  getNotificationPermissionStatus,
  NotificationPermissionStatus,
  requestNotificationPermissions,
  setDigestFrequency,
} from "../../services/notificationService";
import AppButton from "./AppButton";
import AppModal from "./AppModal";
import ChoiceChips from "./ChoiceChips";

type Props = {
  visible: boolean;
  onClose: () => void;
};

/** Ustawienia powiadomień: uprawnienia, podsumowanie, ponowne planowanie. */
export default function DigestSettingsModal({ visible, onClose }: Props) {
  const styles = useStyles();
  const db = useSQLiteContext();
  const [frequency, setFrequency] = useState(getDigestFrequency);
  const [permission, setPermission] =
    useState<NotificationPermissionStatus | null>(null);
  const [resetting, setResetting] = useState(false);

  const checkPermission = useCallback(async () => {
    setPermission(await getNotificationPermissionStatus());
  }, []);

  useEffect(() => {
    if (visible) checkPermission();
  }, [visible, checkPermission]);

  const handleChange = async (value: DigestFrequency) => {
    setFrequency(value);
    setDigestFrequency(value);
    // Akcja użytkownika – można poprosić o uprawnienia (z komunikatem przy odmowie)
    if (value !== "off") await requestNotificationPermissions();
    await checkPermission();
    refreshNotifications(db);
  };

  const handleEnable = async () => {
    if (permission === "blocked") {
      // Systemowe okno już nie wyskoczy – zostają ustawienia telefonu
      Linking.openSettings();
      return;
    }
    const granted = await requestNotificationPermissions();
    await checkPermission();
    if (granted) refreshNotifications(db, true);
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      if (!(await requestNotificationPermissions())) return;
      await refreshNotifications(db, true);
      const n = await countScheduledNotifications();
      Alert.alert(
        "Powiadomienia zaplanowane",
        n > 0
          ? `Zaplanowano ${n} ${pluralPl(n, "powiadomienie", "powiadomienia", "powiadomień")}.`
          : "Brak przyszłych powiadomień – żaden zapas nie ma przypomnienia w przyszłości.",
      );
    } catch {
      Alert.alert("Błąd", "Nie udało się zaplanować powiadomień.");
    } finally {
      await checkPermission();
      setResetting(false);
    }
  };

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Powiadomienia"
      footer={
        <AppButton title="Zamknij" variant="secondary" onPress={onClose} />
      }
    >
      {permission && permission !== "granted" ? (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            Powiadomienia są wyłączone – nie dostaniesz przypomnień o końcu
            ważności ani podsumowań.
          </Text>
          <AppButton
            title={
              permission === "blocked"
                ? "Otwórz ustawienia telefonu"
                : "Włącz powiadomienia"
            }
            icon="notifications-outline"
            onPress={handleEnable}
            style={styles.flexNone}
          />
        </View>
      ) : null}

      <Text style={styles.heading}>Podsumowanie</Text>
      <Text style={styles.description}>
        Powiadomienie o produktach po terminie i tracących ważność w ciągu 30
        dni – w niedzielę o {DIGEST_HOUR}:00. Gdy nie ma czego zgłaszać,
        powiadomienie się nie pojawia.
      </Text>
      <ChoiceChips
        label="Częstotliwość"
        options={digestFrequencies}
        value={frequency}
        onChange={handleChange}
      />

      <Text style={[styles.heading, styles.section]}>
        Przypomnienia o zapasach
      </Text>
      <Text style={styles.description}>
        Jeśli przypomnienia o końcu ważności lub o zużyciu przestały się
        pojawiać (np. po aktualizacji aplikacji albo gdy telefon zatrzymał ją w
        ramach oszczędzania baterii), zaplanuj je ponownie.
      </Text>
      <AppButton
        title="Zaplanuj ponownie"
        icon="refresh-outline"
        variant="secondary"
        onPress={handleReset}
        loading={resetting}
        style={styles.flexNone}
      />
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    heading: {
      fontSize: 16,
      fontWeight: "bold",
      color: colors.text,
      marginBottom: spacing.xs,
    },
    section: { marginTop: spacing.lg },
    description: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: spacing.md,
    },
    warning: {
      borderWidth: 1,
      borderColor: colors.danger,
      borderRadius: radius.sm,
      padding: spacing.md,
      gap: spacing.md,
      marginBottom: spacing.lg,
    },
    warningText: { fontSize: 14, color: colors.danger },
    flexNone: { flex: 0 },
  }),
);
