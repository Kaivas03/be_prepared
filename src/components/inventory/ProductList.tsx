import { FlatList, StyleSheet, Text, View } from "react-native";

type Props = {
  items: any[];
};

export default function ProductList({ items }: Props) {
  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id.toString()}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.itemName}>{item.name}</Text>
            <Text style={styles.itemQuantity}>{item.quantity} szt.</Text>
          </View>
          <Text style={styles.itemCategory}>{item.category}</Text>
          {item.expiry_date && (
            <Text style={styles.itemDate}>Ważne do: {item.expiry_date}</Text>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 15,
    marginTop: 10,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemName: { fontSize: 16, fontWeight: "bold", color: "#2D3748" },
  itemQuantity: { fontSize: 14, color: "#718096", fontWeight: "bold" },
  itemCategory: { fontSize: 12, color: "#A0AEC0", marginTop: 2 },
  itemDate: { fontSize: 12, color: "#E53E3E", marginTop: 4 },
});
