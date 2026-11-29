import moment from "moment";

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
  return date ? moment(new Date(date)).format(format) : "";
};

export const parseTimeStamp = (
  timeStamp: Date | string,
  format: dateFormats = "DD.MM.YYYY HH:mm",
): string => {
  return timeStamp ? moment(new Date(timeStamp)).format(format) : "";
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
