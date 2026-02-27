import { AntDesign, Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { TouchableOpacity } from "react-native";

export default function TabsLayout() {
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        headerShown: true, // Włączamy nagłówek dla Tabsów
        headerTitleAlign: "center", // Centrujemy tytuł
        headerShadowVisible: false, // Opcjonalnie: usuwa linię pod nagłówkiem
        headerStyle: {
          backgroundColor: "#ffffff", // Możesz tu ustawić kolor tła nagłówka
        },
        headerRight: () => (
          <TouchableOpacity
            onPress={() => router.push("/products")}
            style={{ marginRight: 15 }}
          >
            <AntDesign name="database" size={24} color="#2B6CB0" />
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
  );
}
