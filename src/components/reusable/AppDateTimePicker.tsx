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
import AppButton from "./AppButton";

const isIOS = Platform.OS === "ios";

interface Props {
  value: Date;
  onChange: (date: Date) => void;
  mode: "date" | "time" | "datetime";
  label?: string;
  /** Najwcześniejsza data do wyboru (np. przypomnienie nie w przeszłości). */
  minimumDate?: Date;
}

export default function AppDateTimePicker({
  value,
  onChange,
  mode,
  label,
  minimumDate,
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
    // iOS: picker jest osadzony w formularzu – ponowny tap w pole go zwija
    if (isIOS && show) {
      setShow(false);
      return;
    }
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

      // iOS (spinner): onChange przy każdym ruchu kółka – nie zamykamy,
      // użytkownik zatwierdza przyciskiem „Gotowe”
      if (isIOS) {
        onChange(currentDate);
        return;
      }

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
        <View style={isIOS ? styles.iosPicker : undefined}>
          <DateTimePicker
            value={value}
            // iOS obsługuje tryb „datetime” natywnie w jednym kółku
            mode={isIOS ? mode : internalMode}
            is24Hour={true}
            display={isIOS ? "spinner" : "default"}
            onChange={onPickerChange}
            minimumDate={minimumDate}
            locale="pl-PL"
            themeVariant={isDark ? "dark" : "light"}
          />
          {isIOS && <AppButton title="Gotowe" onPress={() => setShow(false)} />}
        </View>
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
    iosPicker: {
      marginTop: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 8,
      padding: 8,
      backgroundColor: colors.surface,
    },
    text: {
      fontSize: 16,
      color: colors.text,
    },
  }),
);
