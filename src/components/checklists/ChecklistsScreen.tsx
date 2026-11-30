import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import React, { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ChecklistTemplate } from "../../constants/checklistTemplates";
import { makeStyles, radius, spacing, useTheme } from "../../constants/theme";
import {
  Checklist,
  ChecklistWithProgress,
  placementMap,
} from "../../db/dbTypes";
import {
  addChecklist,
  createChecklistFromTemplate,
  deleteChecklist,
  duplicateChecklist,
  fetchChecklistsWithProgress,
  updateChecklist,
} from "../../db/checklistService";
import AppButton from "../reusable/AppButton";
import AppModal from "../reusable/AppModal";
import EmptyState from "../reusable/EmptyState";
import Fab from "../reusable/Fab";
import ProgressBar from "../reusable/ProgressBar";
import ChecklistFormModal from "./ChecklistFormModal";
import CivilDefenseGuide from "./CivilDefenseGuide";
import ChecklistTemplateModal from "./ChecklistTemplateModal";

export default function ChecklistsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const styles = useStyles();
  const { colors } = useTheme();

  const [checklists, setChecklists] = useState<ChecklistWithProgress[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  // undefined = zamknięty, null = nowa lista, obiekt = edycja
  const [form, setForm] = useState<Checklist | null | undefined>(undefined);
  // Menu akcji karty (⋯ lub przytrzymanie)
  const [menuFor, setMenuFor] = useState<ChecklistWithProgress | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const reload = useCallback(async () => {
    try {
      setChecklists(await fetchChecklistsWithProgress(db));
    } catch {
      Alert.alert("Błąd", "Nie udało się wczytać checklist.");
    }
  }, [db]);

  // Odświeżanie przy każdym wejściu na zakładkę (zapasy mogły się zmienić)
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const handleSave = async (c: Omit<Checklist, "id"> & { id?: number }) => {
    try {
      if (c.id) {
        await updateChecklist(db, { ...c, id: c.id });
      } else {
        await addChecklist(db, c);
      }
      setForm(undefined);
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się zapisać checklisty.");
    }
  };

  const handleCreateFromTemplate = async (
    template: ChecklistTemplate,
    people: number,
  ) => {
    setCreating(true);
    try {
      const id = await createChecklistFromTemplate(db, template, people);
      setTemplatesOpen(false);
      router.push({
        pathname: "/checklist/[id]",
        params: { id: id.toString() },
      });
    } catch {
      Alert.alert("Błąd", "Nie udało się utworzyć checklisty z szablonu.");
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (c: Checklist) => {
    setMenuFor(null);
    try {
      await duplicateChecklist(db, c.id);
      reload();
    } catch {
      Alert.alert("Błąd", "Nie udało się zduplikować checklisty.");
    }
  };

  const handleDelete = (c: Checklist) => {
    setMenuFor(null);
    Alert.alert("Usuń", `Czy na pewno chcesz usunąć listę „${c.name}”?`, [
      { text: "Anuluj", style: "cancel" },
      {
        text: "Usuń",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteChecklist(db, c.id);
            reload();
          } catch {
            Alert.alert("Błąd", "Nie udało się usunąć checklisty.");
          }
        },
      },
    ]);
  };

  const renderCard = ({ item }: { item: ChecklistWithProgress }) => {
    const progress =
      item.total_items > 0 ? item.fulfilled_items / item.total_items : 0;
    const done = item.total_items > 0 && progress >= 1;

    return (
      <Pressable
        style={styles.card}
        onPress={() =>
          router.push({
            pathname: "/checklist/[id]",
            params: { id: item.id.toString() },
          })
        }
        onLongPress={() => setMenuFor(item)}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardPlacement}>
              {placementMap[item.placement]}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setMenuFor(item)}
            hitSlop={10}
            accessibilityLabel="Więcej akcji"
          >
            <Ionicons
              name="ellipsis-horizontal"
              size={22}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
        {item.description ? (
          <Text style={styles.cardSubtitle} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <ProgressBar
          value={progress}
          color={done ? colors.success : colors.primary}
          style={styles.progress}
        />
        <Text style={styles.progressText}>
          {item.total_items === 0
            ? "Brak pozycji"
            : `${Math.round(progress * 100)}% (${item.fulfilled_items}/${item.total_items})`}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={checklists}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderCard}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <>
            <AppButton
              variant="secondary"
              icon="albums-outline"
              title="Utwórz z szablonu"
              style={styles.templateButton}
              onPress={() => setTemplatesOpen(true)}
            />
            <CivilDefenseGuide compact />
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="list-outline"
            text="Nie masz jeszcze checklist."
            actionLabel="Utwórz pierwszą checklistę"
            onAction={() => setForm(null)}
          />
        }
      />

      <Fab onPress={() => setForm(null)} />

      <ChecklistFormModal
        visible={form !== undefined}
        onClose={() => setForm(undefined)}
        checklist={form ?? null}
        onSave={handleSave}
      />

      <ChecklistTemplateModal
        visible={templatesOpen}
        onClose={() => setTemplatesOpen(false)}
        onCreate={handleCreateFromTemplate}
        saving={creating}
      />

      <AppModal
        visible={menuFor !== null}
        onClose={() => setMenuFor(null)}
        title={menuFor?.name ?? ""}
      >
        {menuFor && (
          <View style={styles.menu}>
            <AppButton
              variant="secondary"
              icon="create-outline"
              title="Edytuj"
              style={styles.menuButton}
              onPress={() => {
                setForm(menuFor);
                setMenuFor(null);
              }}
            />
            <AppButton
              variant="secondary"
              icon="copy-outline"
              title="Duplikuj"
              style={styles.menuButton}
              onPress={() => handleDuplicate(menuFor)}
            />
            <AppButton
              variant="danger"
              icon="trash-outline"
              title="Usuń"
              style={styles.menuButton}
              onPress={() => handleDelete(menuFor)}
            />
            <AppButton
              variant="secondary"
              title="Anuluj"
              style={styles.menuButton}
              onPress={() => setMenuFor(null)}
            />
          </View>
        )}
      </AppModal>
    </View>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    list: { padding: spacing.lg, paddingBottom: 100 },
    card: {
      backgroundColor: colors.surface,
      padding: spacing.lg,
      borderRadius: radius.md,
      marginBottom: spacing.md,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 3,
    },
    cardHeader: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: spacing.sm,
    },
    cardTitle: { fontSize: 18, fontWeight: "700", color: colors.text },
    cardPlacement: {
      fontSize: 12,
      fontWeight: "600",
      color: colors.textMuted,
      marginTop: 2,
    },
    cardSubtitle: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
    progress: { marginTop: spacing.md },
    progressText: {
      fontSize: 11,
      color: colors.textMuted,
      marginTop: 4,
      fontWeight: "600",
    },
    templateButton: { flex: 0, marginBottom: spacing.sm },
    menu: { gap: spacing.sm },
    menuButton: { flex: 0 },
  }),
);
