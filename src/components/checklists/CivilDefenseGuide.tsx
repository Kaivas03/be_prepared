import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Alert,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { TEMPLATE_SOURCE } from "../../constants/checklistTemplates";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";

const openUrl = (url: string) =>
  Linking.openURL(url).catch(() =>
    Alert.alert("Błąd", `Nie udało się otworzyć strony:\n${url}`),
  );

type Props = {
  /** `compact` – jedna linia z linkiem do PDF (lista checklist). */
  compact?: boolean;
};

/** Informacja o poradniku Civil Defense, na którym oparto szablony checklist. */
export default function CivilDefenseGuide({ compact = false }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();

  if (compact) {
    return (
      <TouchableOpacity
        style={styles.compact}
        onPress={() => openUrl(TEMPLATE_SOURCE.pdfUrl)}
        accessibilityRole="link"
        accessibilityLabel="Otwórz poradnik Civil Defense (PDF)"
      >
        <Ionicons name="book-outline" size={16} color={colors.textMuted} />
        <Text style={styles.compactText}>
          Szablony na podstawie poradnika{" "}
          <Text style={styles.link}>
            Civil Defense „Przygotuj się na kryzys!”
          </Text>
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Ionicons name="book-outline" size={18} color={colors.text} />
        <Text style={styles.title}>Źródło szablonów</Text>
      </View>
      <Text style={styles.text}>
        Szablony powstały na podstawie poradnika „{TEMPLATE_SOURCE.title}”
        zespołu {TEMPLATE_SOURCE.author}. Przeczytaj go w całości – znajdziesz w
        nim m.in. zasady pierwszej pomocy, uzdatniania wody, postępowania po
        ogłoszeniu alarmu i przygotowania do ewakuacji.
      </Text>
      <View style={styles.links}>
        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => openUrl(TEMPLATE_SOURCE.pdfUrl)}
          accessibilityRole="link"
        >
          <Ionicons
            name="document-text-outline"
            size={16}
            color={colors.text}
          />
          <Text style={styles.linkButtonText}>Poradnik (PDF)</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => openUrl(TEMPLATE_SOURCE.siteUrl)}
          accessibilityRole="link"
        >
          <Ionicons name="globe-outline" size={16} color={colors.text} />
          <Text style={styles.linkButtonText}>civildefense.pl</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    compact: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      marginBottom: spacing.md,
      paddingHorizontal: spacing.xs,
    },
    compactText: { flex: 1, fontSize: 12, color: colors.textMuted },
    link: { color: colors.text, textDecorationLine: "underline" },
    box: {
      padding: spacing.md,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      marginBottom: spacing.md,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      marginBottom: spacing.xs,
    },
    title: { fontSize: 14, fontWeight: "700", color: colors.text },
    text: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
    links: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    linkButton: {
      flexDirection: "row",
      alignItems: "center",
      gap: spacing.xs,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.track,
    },
    linkButtonText: { fontSize: 13, fontWeight: "600", color: colors.text },
  }),
);
