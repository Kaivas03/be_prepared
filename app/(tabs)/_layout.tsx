import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { useState } from "react";
import { TouchableOpacity } from "react-native";
import ThemeModal from "../../src/components/reusable/ThemeModal";
import { useTheme } from "../../src/constants/theme";

export default function TabsLayout() {
  const router = useRouter();
  const { colors } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: true, // Włączamy nagłówek dla Tabsów
          headerTitleAlign: "center", // Centrujemy tytuł
          headerShadowVisible: false, // Opcjonalnie: usuwa linię pod nagłówkiem
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          headerStyle: {
            backgroundColor: colors.surface, // Możesz tu ustawić kolor tła nagłówka
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.push("/products")}
              style={{ marginLeft: 25 }}
              accessibilityLabel="Produkty"
            >
              <Ionicons
                name="pricetags-outline"
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setThemeOpen(true)}
              style={{ marginRight: 25 }}
              accessibilityLabel="Motyw"
            >
              <Ionicons
                name="contrast-outline"
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      >
        <Tabs.Screen
          name="dashboard"
          options={{
            title: "Pulpit",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="speedometer-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="inventory"
          options={{
            title: "Zapasy",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="cube-outline" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="checklists"
          options={{
            title: "Checklisty",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="list-outline" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
      <ThemeModal visible={themeOpen} onClose={() => setThemeOpen(false)} />
    </>
  );
}
