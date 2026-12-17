import {
  DarkTheme,
  DefaultTheme,
  Theme,
  ThemeProvider,
} from "@react-navigation/native";
import * as Notifications from "expo-notifications";
import { Stack, useRouter } from "expo-router";
import { SQLiteDatabase, SQLiteProvider } from "expo-sqlite";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useMemo } from "react";
import { Platform } from "react-native";
import { initThemeMode, useTheme } from "../src/constants/theme";
import { initializeDatabase } from "../src/db/database";
import { refreshNotifications } from "../src/db/resourceService";
import { DIGEST_NOTIFICATION_TYPE } from "../src/services/notificationService";

// Zapisany wybór motywu stosujemy przed pierwszym renderem
initThemeMode();

async function onDatabaseInit(db: SQLiteDatabase) {
  await initializeDatabase(db);
  // Odnawia serię podsumowań i przeplanowuje powiadomienia (limit iOS) –
  // w tle, bez wstrzymywania startu. Na Androidzie zawsze od nowa: system mógł
  // skasować alarmy, a lista zaplanowanych tego nie pokazuje.
  refreshNotifications(db, Platform.OS === "android");
}

/** Tap w powiadomienie z podsumowaniem → Pulpit (także przy zimnym starcie). */
function useDigestNotificationResponse() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (
      response &&
      response.actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
      response.notification.request.content.data?.type ===
        DIGEST_NOTIFICATION_TYPE
    ) {
      // Czyścimy, żeby ponowne zamontowanie nie nawigowało drugi raz
      Notifications.clearLastNotificationResponse();
      router.navigate("/dashboard");
    }
  }, [response, router]);
}

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  useDigestNotificationResponse();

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
      <SQLiteProvider databaseName="prepper.db" onInit={onDatabaseInit}>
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
