import { SQLiteProvider } from "expo-sqlite";
import React, { useState } from "react";
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { initializeDatabase } from "./db/database";
import DashboardScreen from "./views/dashboard/DashboardScreen";
import InventoryScreen from "./views/inventory/InventoryScreen";

export default function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>
            {activeTab === "Dashboard" ? "Podsumowanie" : "Mój Magazyn"}
          </Text>
        </View>

        {/* Kontener na ekrany */}
        <View style={styles.content}>
          {activeTab === "Dashboard" ? (
            <DashboardScreen />
          ) : (
            <InventoryScreen />
          )}
        </View>

        {/* Prosty pasek nawigacji na dole */}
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
  },
  navButton: { flex: 1, padding: 15, alignItems: "center" },
  navText: { fontSize: 16, color: "#A0AEC0", fontWeight: "bold" },
  navTextActive: { color: "#2B6CB0" },
});
