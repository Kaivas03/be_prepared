import * as Notifications from "expo-notifications";
import moment from "moment";
import { Alert } from "react-native";
import { pluralPl } from "../constants/utils";
import { Resource } from "../db/dbTypes";

/** Godzina przypomnienia o końcu ważności (na razie stała). */
export const EXP_REMIND_HOUR = 9;

/** Termin przypomnienia o ważności: `expiration − days` o 9:00. */
export const expirationReminderDate = (expiration: string, days: number) =>
  moment(expiration, "YYYY-MM-DD")
    .subtract(days, "days")
    .hour(EXP_REMIND_HOUR)
    .minute(0)
    .second(0)
    .millisecond(0)
    .toDate();

const expiresInText = (days: number) => {
  if (days === 0) return "traci ważność dziś";
  if (days === 1) return "traci ważność jutro";
  return `traci ważność za ${days} ${pluralPl(days, "dzień", "dni", "dni")}`;
};

// Konfiguracja jak powiadomienia mają się zachowywać, gdy aplikacja jest otwarta

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Ciche sprawdzenie statusu – bez prośby i bez komunikatu
export const hasNotificationPermission = async () => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
};

// Prosi o uprawnienia (jeśli trzeba) i informuje użytkownika o odmowie.
// Wywoływać dopiero w reakcji na akcję użytkownika, nie przy starcie aplikacji.
export const requestNotificationPermissions = async (showAlert = true) => {
  if (await hasNotificationPermission()) return true;

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== "granted") {
    if (showAlert) {
      Alert.alert(
        "Brak uprawnień",
        "Aby otrzymywać powiadomienia, zezwól na nie w ustawieniach telefonu.",
      );
    }
    return false;
  }
  return true;
};

export const cancelResourceNotifications = async (resourceId: number) => {
  await Notifications.cancelScheduledNotificationAsync(`exp_${resourceId}`);
  await Notifications.cancelScheduledNotificationAsync(`rem_${resourceId}`);
};

// Planowanie powiadomień (wywoływane przy dodawaniu i edycji)
export const scheduleResourceNotifications = async (
  resourceId: number,
  resource: Omit<Resource, "id"> | Resource,
) => {
  const productName = resource.product.name;

  // 1. PRZYPOMNIENIE O KOŃCU WAŻNOŚCI – `exp_remind_days` przed terminem, 9:00.
  // Bez ilości w treści – „Zużyj 1” nie przeplanowuje powiadomień.
  const days = resource.exp_remind_days;
  if (resource.expiration && days !== undefined && days !== null) {
    const expDate = expirationReminderDate(resource.expiration, days);

    // Ustawiamy tylko, jeśli data jest w przyszłości
    if (expDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `exp_${resourceId}`, // Kluczowe: unikalne ID wygasania
        content: {
          title: "Koniec ważności produktu! ⚠️",
          body: `Twój produkt „${productName}” ${expiresInText(days)}`,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: expDate,
        },
      });
    }
  }

  // 2. PRZYPOMNIENIE O PLANOWANYM ZUŻYCIU
  if (resource.remind) {
    const remindDate = moment(resource.remind).toDate();

    if (remindDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `rem_${resourceId}`, // Kluczowe: unikalne ID przypomnienia
        content: {
          title: `Przypomnienie: ${productName} 🔔`,
          body: resource.remind_text || `Czas zużyć: ${productName}`,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: remindDate,
        },
      });
    }
  }
};
