import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { useEffect } from "react";
import { initializeDatabase } from "../src/db/database";
import { requestNotificationPermissions } from "../src/services/notificationService";

export default function RootLayout() {
  useEffect(() => {
    // Prosimy o uprawnienia zaraz po wejściu na pulpit
    requestNotificationPermissions();
  }, []);

  return (
    <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
      <Stack
        initialRouteName="(tabs)"
        screenOptions={{
          headerShown: false,
        }}
      >
        {/* Jeśli masz inne ekrany poza tabsami (np. modal dodawania), 
            możesz je tu zdefiniować i im włączyć nagłówki */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="products"
          options={{
            presentation: "modal",
            headerTitle: "Zasoby",
            headerShown: true,
            headerTitleAlign: "center",
          }}
        />
      </Stack>
    </SQLiteProvider>
  );
}
