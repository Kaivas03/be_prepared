import { useSQLiteContext } from "expo-sqlite";
import React, { useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

export default function DashboardScreen() {
  const db = useSQLiteContext();
  const [expiringItems, setExpiringItems] = useState<any[]>([]);

  // const fetchDashboardData = async () => {
  //   // Pobieramy 5 produktów z najkrótszą datą ważności (które nie są puste)
  //   const query = `
  //     SELECT p.name, i.quantity, i.expiry_date
  //     FROM inventory i
  //     JOIN products p ON i.product_id = p.id
  //     WHERE i.expiry_date IS NOT NULL
  //     ORDER BY i.expiry_date ASC
  //     LIMIT 5
  //   `;
  //   const result = await db.getAllAsync(query);
  //   setExpiringItems(result);
  // };

  // // Ładujemy dane przy starcie komponentu
  // React.useEffect(() => {
  //   fetchDashboardData();
  // }, []);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Status Zapasów</Text>
        <Text style={styles.cardText}>Wszystkie produkty są aktualne.</Text>
        {/* Tutaj w przyszłości dodamy logikę liczenia % uzupełnienia checklist */}
      </View>

      <Text style={styles.sectionTitle}>Zbliżający się termin ważności:</Text>

      <FlatList
        data={expiringItems}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <Text style={styles.itemName}>
              {item.name} ({item.quantity} szt.)
            </Text>
            <Text style={styles.itemDate}>{item.expiry_date}</Text>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Brak produktów z datą ważności.</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: "#F5F7FA" },
  card: {
    backgroundColor: "#48BB78",
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  cardTitle: { color: "white", fontSize: 18, fontWeight: "bold" },
  cardText: { color: "white", marginTop: 5 },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2D3748",
    marginBottom: 10,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "white",
    padding: 15,
    borderRadius: 8,
    marginBottom: 8,
  },
  itemName: { fontSize: 16, color: "#2D3748" },
  itemDate: { fontSize: 14, color: "#E53E3E", fontWeight: "bold" },
  emptyText: { color: "#A0AEC0", textAlign: "center", marginTop: 20 },
});
