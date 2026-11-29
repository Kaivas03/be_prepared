import {
  DarkTheme,
  DefaultTheme,
  Theme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useMemo } from "react";
import { initThemeMode, useTheme } from "../src/constants/theme";
import { initializeDatabase } from "../src/db/database";

// Zapisany wybór motywu stosujemy przed pierwszym renderem
initThemeMode();

export default function RootLayout() {
  const { colors, isDark } = useTheme();

  // Motyw nawigacji (nagłówki, pasek zakładek) z palety aplikacji
  const navTheme = useMemo<Theme>(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.danger,
      },
    };
  }, [colors, isDark]);

  // Tło natywnego widoku głównego – bez białego błysku przy przejściach w ciemnym motywie
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <SQLiteProvider databaseName="prepper.db" onInit={initializeDatabase}>
        <Stack
          initialRouteName="(tabs)"
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="checklist/[id]"
            options={{
              headerShown: true,
              headerTitleAlign: "center",
              headerBackTitle: "Checklisty",
            }}
          />
          <Stack.Screen
            name="products"
            options={{
              presentation: "modal",
              headerTitle: "Produkty",
              headerShown: true,
              headerTitleAlign: "center",
            }}
          />
        </Stack>
      </SQLiteProvider>
    </ThemeProvider>
  );
}
