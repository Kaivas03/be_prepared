import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { initializeDatabase } from "../src/db/database";

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
      <Stack
        screenOptions={{
          headerTitleAlign: "center",
        }}
      />
    </SQLiteProvider>
  );
}
