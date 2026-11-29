import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import React, { useState } from "react";
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { makeStyles, useTheme } from "../../constants/theme";
import { parseDate, parseTimeStamp } from "../../constants/utils";

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  mode: "date" | "time" | "datetime";
  label?: string;
}

export default function AppDateTimePicker({
  value,
  onChange,
  mode,
  label,
}: Props) {
  const styles = useStyles();
  const { colors, isDark } = useTheme();
  const [show, setShow] = useState(false);
  const [internalMode, setInternalMode] = useState<"date" | "time">(
    mode === "datetime" ? "date" : mode,
  );

  // Funkcja określająca co wyświetlić w polu tekstowym
  const getDisplayText = () => {
    if (mode === "date") return parseDate(value, "DD.MM.YYYY");
    if (mode === "time") return parseDate(value, "HH:mm");
    return parseTimeStamp(value, "DD.MM.YYYY HH:mm");
  };

  const handleShow = () => {
    setInternalMode(mode === "datetime" ? "date" : mode);
    setShow(true);
  };

  const onPickerChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    // Jeśli użytkownik kliknął "Anuluj" (Android)
    if (event.type === "dismissed") {
      setShow(false);
      return;
    }

    if (selectedDate) {
      const currentDate = selectedDate;

      // Specjalna obsługa trybu 'datetime' dla Androida (wyświetla date, potem time)
      if (
        Platform.OS === "android" &&
        mode === "datetime" &&
        internalMode === "date"
      ) {
        setShow(false); // Zamykamy kalendarz
        setInternalMode("time"); // Przełączamy na czas
        setTimeout(() => setShow(true), 100); // Otwieramy zegar z lekkim opóźnieniem
        onChange(currentDate);
      } else {
        setShow(false);
        onChange(currentDate);
      }
    }
  };

  return (
    <View style={styles.container}>
      {label && <Text style={styles.label}>{label}</Text>}

      <TouchableOpacity style={styles.pickerTrigger} onPress={handleShow}>
        <Ionicons
          name={mode === "time" ? "time-outline" : "calendar-outline"}
          size={20}
          color={colors.textSecondary}
        />
        <Text style={styles.text}>{getDisplayText()}</Text>
      </TouchableOpacity>

      {show && (
        <DateTimePicker
          value={value}
          mode={internalMode}
          is24Hour={true}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onPickerChange}
          themeVariant={isDark ? "dark" : "light"}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: {
      marginBottom: 15,
    },
    label: {
      fontSize: 14,
      fontWeight: "600",
      color: colors.textSecondary,
      marginBottom: 6,
    },
    pickerTrigger: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 12,
      gap: 10,
    },
    text: {
      fontSize: 16,
      color: colors.text,
    },
  }),
);
