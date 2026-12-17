import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { useState } from "react";
import { TouchableOpacity, View } from "react-native";
import DigestSettingsModal from "../../src/components/reusable/DigestSettingsModal";
import OnboardingModal, {
  getOnboardingSeen,
} from "../../src/components/reusable/OnboardingModal";
import ThemeModal from "../../src/components/reusable/ThemeModal";
import { useTheme } from "../../src/constants/theme";

export default function TabsLayout() {
  const router = useRouter();
  const { colors } = useTheme();
  const [themeOpen, setThemeOpen] = useState(false);
  const [digestOpen, setDigestOpen] = useState(false);
  // Samouczek przy pierwszym uruchomieniu; później z ikony pomocy
  const [onboardingOpen, setOnboardingOpen] = useState(
    () => !getOnboardingSeen(),
  );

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
            <View style={{ flexDirection: "row", marginLeft: 25, gap: 20 }}>
              <TouchableOpacity
                onPress={() => router.push("/products")}
                accessibilityLabel="Produkty"
              >
                <Ionicons
                  name="pricetags-outline"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setOnboardingOpen(true)}
                accessibilityLabel="Jak korzystać z aplikacji"
              >
                <Ionicons
                  name="help-circle-outline"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          ),
          headerRight: () => (
            <View style={{ flexDirection: "row", marginRight: 25, gap: 20 }}>
              <TouchableOpacity
                onPress={() => setDigestOpen(true)}
                accessibilityLabel="Powiadomienia"
              >
                <Ionicons
                  name="notifications-outline"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setThemeOpen(true)}
                accessibilityLabel="Motyw"
              >
                <Ionicons
                  name="contrast-outline"
                  size={24}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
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
        <Tabs.Screen
          name="shopping"
          options={{
            title: "Zakupy",
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="cart-outline" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
      <ThemeModal visible={themeOpen} onClose={() => setThemeOpen(false)} />
      <DigestSettingsModal
        visible={digestOpen}
        onClose={() => setDigestOpen(false)}
      />
      <OnboardingModal
        visible={onboardingOpen}
        onClose={() => setOnboardingOpen(false)}
      />
    </>
  );
}
