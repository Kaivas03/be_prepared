import { useEffect } from "react";
import { Alert, Button, View } from "react-native";
import {
  requestNotificationPermissions,
  scheduleExpiryNotification,
  sendImmediateNotification,
} from "../../services/notificationService";

export default function ProductsModal() {
  useEffect(() => {
    // Prosimy o uprawnienia zaraz po wejściu na pulpit
    requestNotificationPermissions();
  }, []);

  const handleTestSchedule = () => {
    // Planujemy powiadomienie na za 10 sekund od teraz
    const futureDate = new Date(Date.now() + 10000);
    scheduleExpiryNotification("Fasola w puszce", futureDate);
    Alert.alert("Zaplanowano!", "Powiadomienie pojawi się za 10 sekund.");
  };

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
      }}
    >
      <Button
        title="Wyślij powiadomienie teraz"
        onPress={sendImmediateNotification}
      />

      <Button
        title="Zaplanuj przypomnienie (10s)"
        color="orange"
        onPress={handleTestSchedule}
      />
    </View>
  );
}
