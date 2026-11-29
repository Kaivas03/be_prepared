import * as Notifications from "expo-notifications";
import moment from "moment";
import { Alert } from "react-native";
import { Resource } from "../db/dbTypes";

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

  // 1. POWIADOMIENIE O KOŃCU WAŻNOŚCI
  if (resource.expiration) {
    const expDate = moment(resource.expiration)
      .subtract(1, "days")
      .hour(9)
      .minute(0)
      .toDate(); // Ustawiamy na 9:00 rano

    // Ustawiamy tylko, jeśli data jest w przyszłości
    if (expDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `exp_${resourceId}`, // Kluczowe: unikalne ID wygasania
        content: {
          title: "Koniec ważności produktu! ⚠️",
          body: `Twój produkt "${productName}" (Ilość: ${resource.ammount}) traci ważność jutro`,
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: expDate,
        },
      });
    }
  }

  // 2. WŁASNE POWIADOMIENIE (Custom Reminder)
  if (resource.remind) {
    const remindDate = new Date(resource.remind);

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
