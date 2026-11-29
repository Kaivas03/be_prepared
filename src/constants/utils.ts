import moment from "moment";
import { NO_EXPIRATION, type Product } from "../db/dbTypes";
import type { ThemeColors } from "./theme";

type dateFormats =
  | "DD.MM.YYYY"
  | "DD.MM.YYYY HH:mm"
  | "DD.MM.YYYY HH:mm:ss"
  | "HH:mm"
  | "HH:mm:ss";

export const formatDateToSave = (
  date: Date | string,
  timestamp = false,
): string => {
  if (timestamp) {
    return moment(date).format("YYYY-MM-DDTHH:mm");
  } else {
    return moment(date).format("YYYY-MM-DD");
  }
};

export const parseDate = (
  date: Date | string,
  format: dateFormats = "DD.MM.YYYY",
): string => {
  return date ? moment(date).format(format) : "";
};

export const parseTimeStamp = (
  timeStamp: Date | string,
  format: dateFormats = "DD.MM.YYYY HH:mm",
): string => {
  return timeStamp ? moment(timeStamp).format(format) : "";
};

export const validateNumericInput = (
  text: string,
  allowDecimal: boolean = true,
  max: number = 999999, // Twoja górna granica
) => {
  // 1. Zamień przecinek na kropkę (wygoda dla polskich użytkowników)
  let cleanText = text.replace(",", ".");

  // 2. Usuń wszystko, co nie jest cyfrą lub kropką
  cleanText = cleanText.replace(allowDecimal ? /[^\d.]/g : /[^\d]/g, "");

  // 3. Jeśli mamy więcej niż jedną kropkę, zostaw tylko pierwszą
  if (allowDecimal) {
    const parts = cleanText.split(".");
    if (parts.length > 2) {
      cleanText = parts[0] + "." + parts.slice(1).join("");
    }
  }

  // 4. Obsługa pustego pola (zwracamy pusty string, by uniknąć NaN)
  if (cleanText === "" || cleanText === ".") {
    return { display: cleanText, value: 0, isValid: false };
  }

  // 5. Parsowanie na liczbę
  const numericValue = allowDecimal
    ? parseFloat(cleanText)
    : parseInt(cleanText, 10);

  // 6. Walidacja zakresu (0 < x <= max)
  if (numericValue <= 0) {
    return { display: "", value: 0, isValid: false };
  }

  if (numericValue > max) {
    // Zwracamy zlimitowaną wartość
    return { display: max.toString(), value: max, isValid: true };
  }

  return { display: cleanText, value: numericValue, isValid: true };
};

/** Polska odmiana liczebnika: pluralPl(5, "produkt", "produkty", "produktów"). */
export const pluralPl = (
  n: number,
  one: string,
  few: string,
  many: string,
): string => {
  if (n === 1) return one;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
};

/** Czy zapas ma termin ważności (a nie umowne „bez terminu”). */
export const hasExpiration = (expiration: string): boolean =>
  !!expiration && expiration !== NO_EXPIRATION;

/** Liczba dni od dziś do daty `YYYY-MM-DD` (ujemna = po terminie). */
export const daysUntil = (date: string): number =>
  moment(date, "YYYY-MM-DD").diff(moment().startOf("day"), "days");

/** Etykieta terminu: „dziś”, „za N dni”, „N dni po terminie”. */
export const formatDaysLeft = (days: number): string => {
  if (days === 0) return "dziś";
  const abs = Math.abs(days);
  const label = `${abs} ${pluralPl(abs, "dzień", "dni", "dni")}`;
  return days > 0 ? `za ${label}` : `${label} po terminie`;
};

/** Etykieta planowanej daty (np. zużycia): „dziś”, „za N dni”, „N dni temu”. */
export const formatDaysRelative = (days: number): string => {
  if (days === 0) return "dziś";
  const abs = Math.abs(days);
  const label = `${abs} ${pluralPl(abs, "dzień", "dni", "dni")}`;
  return days > 0 ? `za ${label}` : `${label} temu`;
};

/** Próg „traci ważność wkrótce” (dni) – Pulpit, karty zapasów. */
export const EXPIRING_SOON_DAYS = 30;

/** Kolor terminu: po terminie – danger, wkrótce – warning, dalej – textMuted. */
export const expirationColor = (days: number, colors: ThemeColors): string => {
  if (days < 0) return colors.danger;
  if (days <= EXPIRING_SOON_DAYS) return colors.warning;
  return colors.textMuted;
};

/** „3 × 500 g”, „3 l” (bez wielkości) albo „3 szt.” (bez jednostki). */
export const formatQuantity = (
  ammount: number,
  product: Pick<Product, "size" | "unit">,
): string => {
  const unit = product.unit?.trim();
  if (!unit) return `${ammount} szt.`;
  if (!product.size) return `${ammount} ${unit}`;
  return `${ammount} × ${String(product.size).replace(".", ",")} ${unit}`;
};
