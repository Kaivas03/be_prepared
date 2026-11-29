import { useSQLiteContext } from "expo-sqlite";
import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { makeStyles, spacing } from "../../constants/theme";
import { refreshNotifications } from "../../db/resourceService";
import {
  DIGEST_HOUR,
  DigestFrequency,
  digestFrequencies,
  getDigestFrequency,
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

/** Częstotliwość okresowego podsumowania przeterminowanych produktów. */
export default function DigestSettingsModal({ visible, onClose }: Props) {
  const styles = useStyles();
  const db = useSQLiteContext();
  const [frequency, setFrequency] = useState(getDigestFrequency);

  const handleChange = async (value: DigestFrequency) => {
    setFrequency(value);
    setDigestFrequency(value);
    // Akcja użytkownika – można poprosić o uprawnienia (z komunikatem przy odmowie)
    if (value !== "off") await requestNotificationPermissions();
    refreshNotifications(db);
  };

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Podsumowanie"
      footer={
        <AppButton title="Zamknij" variant="secondary" onPress={onClose} />
      }
    >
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
    </AppModal>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    description: {
      fontSize: 14,
      color: colors.textSecondary,
      marginBottom: spacing.md,
    },
  }),
);
