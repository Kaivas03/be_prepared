// app/_layout.tsx
import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { initializeDatabase } from "../src/db/database";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
      <Stack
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
            presentation: "modal", // Kluczowe: to robi z ekranu modal
            headerTitle: "Dodaj nowy element",
            headerShown: true,
            headerTitleAlign: "center",
          }}
        />
      </Stack>
    </SQLiteProvider>
  );
}
