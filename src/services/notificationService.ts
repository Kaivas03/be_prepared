import * as Notifications from "expo-notifications";
import moment from "moment";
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

export const requestNotificationPermissions = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== "granted") {
    alert("Brak uprawnień do powiadomień!");
    return false;
  }
  return true;
};

// 1. Powiadomienie natychmiastowe (Testowe)
export const sendImmediateNotification = async () => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Test powiadomienia 🔔",
      body: "To powiadomienie pojawiło się po naciśnięciu przycisku!",
      data: { data: "goes here" },
    },
    trigger: null, // null oznacza "natychmiast"
  });
};

// 2. Powiadomienie na konkretną datę (Planowane)
export const scheduleExpiryNotification = async (
  itemName: string,
  date: Date,
) => {
  // Ustawiamy powiadomienie np. na godzinę 9:00 rano w dniu wygaśnięcia
  // (Możesz też odjąć np. 3 dni od daty: new Date(date.getTime() - 3 * 24 * 60 * 60 * 1000))

  const trigger = date;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "Kończy się ważność! ⚠️",
      body: `Produkt: ${itemName} wygasa dzisiaj! Sprawdź swoje zapasy.`,
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: trigger,
    },
  });

  // const all = await Notifications.getAllScheduledNotificationsAsync();
  // all.forEach((n) => {
  //   console.log(n);
  // });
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
  if (resource.remind && resource.remind_text) {
    const remindDate = new Date(resource.remind);

    if (remindDate > new Date()) {
      await Notifications.scheduleNotificationAsync({
        identifier: `rem_${resourceId}`, // Kluczowe: unikalne ID przypomnienia
        content: {
          title: `Przypomnienie: ${productName} 🔔`,
          body: resource.remind_text, // Własny tekst od użytkownika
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
