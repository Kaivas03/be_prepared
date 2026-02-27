import * as Notifications from "expo-notifications";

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
