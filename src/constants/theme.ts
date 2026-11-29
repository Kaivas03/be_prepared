import Storage from "expo-sqlite/kv-store";
import { useMemo, useSyncExternalStore } from "react";
import { Appearance, useColorScheme } from "react-native";

/**
 * Motyw czarno-biały (spójny z ikoną aplikacji). Ciemny motyw to odwrócenie
 * jasnego: czerń ↔ biel. Kolory statusów (danger/success/warning) zostają
 * barwne, bo niosą znaczenie (np. przeterminowany zapas).
 */
const light = {
  primary: "#111111",
  onPrimary: "#FFFFFF", // tekst/ikony na tle `primary`
  primaryLight: "#9E9E9E",
  secondary: "#E4E4E4", // neutralny przycisk (np. „Anuluj”)
  onSecondary: "#111111",

  danger: "#D32F2F",
  onDanger: "#FFFFFF",
  success: "#2E7D32",
  warning: "#E08600",

  text: "#111111",
  textSecondary: "#3D3D3D",
  textMuted: "#6B6B6B",
  textDisabled: "#A3A3A3",

  border: "#E0E0E0",
  surface: "#FFFFFF",
  background: "#F4F4F4",
  track: "#EBEBEB",

  shadow: "#000000",
  overlay: "rgba(0,0,0,0.5)",
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  primary: "#F2F2F2",
  onPrimary: "#111111",
  primaryLight: "#6B6B6B",
  secondary: "#2E2E2E",
  onSecondary: "#F2F2F2",

  danger: "#E5484D",
  onDanger: "#FFFFFF",
  success: "#5DB761",
  warning: "#F5A524",

  text: "#F2F2F2",
  textSecondary: "#C7C7C7",
  textMuted: "#999999",
  textDisabled: "#6B6B6B",

  border: "#2E2E2E",
  surface: "#1A1A1A",
  background: "#0D0D0D",
  track: "#2A2A2A",

  shadow: "#000000",
  overlay: "rgba(0,0,0,0.7)",
};

export const palettes = { light, dark } as const;

/* ---------- Wybór motywu (systemowy / jasny / ciemny) ---------- */

export type ThemeMode = "system" | "light" | "dark";

export const themeModes: {
  id: ThemeMode;
  name: string;
  icon: "phone-portrait-outline" | "sunny-outline" | "moon-outline";
}[] = [
  { id: "system", name: "Systemowy", icon: "phone-portrait-outline" },
  { id: "light", name: "Jasny", icon: "sunny-outline" },
  { id: "dark", name: "Ciemny", icon: "moon-outline" },
];

// Preferencja w osobnym magazynie klucz-wartość (nie w `prepper.db` – bez migracji)
const THEME_MODE_KEY = "themeMode";

function readThemeMode(): ThemeMode {
  try {
    const v = Storage.getItemSync(THEME_MODE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

let currentMode: ThemeMode = readThemeMode();
const listeners = new Set<() => void>();

// Natywne elementy (Alert, klawiatura, DateTimePicker) też podążają za wyborem
function applyNativeScheme(mode: ThemeMode) {
  Appearance.setColorScheme(mode === "system" ? null : mode); // null = wg systemu
}

/** Wywołać raz przy starcie aplikacji (przed renderem). */
export function initThemeMode() {
  applyNativeScheme(currentMode);
}

export function setThemeMode(mode: ThemeMode) {
  currentMode = mode;
  try {
    Storage.setItemSync(THEME_MODE_KEY, mode);
  } catch {
    // brak zapisu = wybór obowiązuje do restartu
  }
  applyNativeScheme(mode);
  listeners.forEach((l) => l());
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => currentMode,
  );
}

/** Aktualna paleta wg wybranego motywu (lub ustawienia systemu). */
export function useTheme() {
  const mode = useThemeMode();
  const system = useColorScheme();
  const isDark = mode === "system" ? system === "dark" : mode === "dark";
  return { colors: isDark ? dark : light, isDark };
}

/**
 * Style zależne od motywu. Użycie:
 *   const useStyles = makeStyles((c) => StyleSheet.create({ ... }));
 *   const styles = useStyles(); // w komponencie
 */
export function makeStyles<T>(factory: (c: ThemeColors) => T) {
  const cache: { light?: T; dark?: T } = {};
  return function useStyles(): T {
    const { isDark } = useTheme();
    return useMemo(() => {
      const key = isDark ? "dark" : "light";
      return (cache[key] ??= factory(isDark ? dark : light));
    }, [isDark]);
  };
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 28,
} as const;
