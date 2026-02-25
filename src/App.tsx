import { SQLiteProvider } from "expo-sqlite";
import React, { useState } from "react";
import {
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ChecklistsScreen from "./components/checklists/ChecklistsScreen";
import DashboardScreen from "./components/dashboard/DashboardScreen";
import InventoryScreen from "./components/inventory/InventoryScreen";
import { initializeDatabase } from "./db/database";

export default function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");

  const renderScreen = () => {
    switch (activeTab) {
      case "Dashboard":
        return <DashboardScreen />;
      case "Inventory":
        return <InventoryScreen />;
      case "Checklists":
        return <ChecklistsScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  const getTitle = () => {
    switch (activeTab) {
      case "Dashboard":
        return "Podsumowanie";
      case "Inventory":
        return "Mój Magazyn";
      case "Checklists":
        return "Checklisty";
      default:
        return "Aplikacja";
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{getTitle()}</Text>
        </View>

        <View style={styles.content}>{renderScreen()}</View>

        {/* NAPRAWIONY PASEK NAWIGACJI */}
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setActiveTab("Dashboard")}
          >
            <Text
              style={[
                styles.navText,
                activeTab === "Dashboard" && styles.navTextActive,
              ]}
            >
              Pulpit
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setActiveTab("Inventory")}
          >
            <Text
              style={[
                styles.navText,
                activeTab === "Inventory" && styles.navTextActive,
              ]}
            >
              Zapasy
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setActiveTab("Checklists")}
          >
            <Text
              style={[
                styles.navText,
                activeTab === "Checklists" && styles.navTextActive,
              ]}
            >
              Checklisty
            </Text>
          </TouchableOpacity>
        </View>
      </SQLiteProvider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    padding: 20,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerTitle: { fontSize: 28, fontWeight: "bold", color: "#1A202C" },
  content: { flex: 1 },
  bottomNav: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    // TO JEST ROZWIĄZANIE TWOJEGO PROBLEMU:
    paddingBottom: Platform.OS === "android" ? 20 : 30, // Odsuwamy od krawędzi ekranu
    paddingTop: 10,
  },
  navButton: { flex: 1, padding: 10, alignItems: "center" },
  navText: { fontSize: 14, color: "#A0AEC0", fontWeight: "bold" },
  navTextActive: { color: "#2B6CB0" },
});
