import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { StoreProvider } from "./src/store/provider";
import ApiStatus from "./src/components/ApiStatus";

export default function App() {
    return (
        <StoreProvider>
            <View style={styles.container}>
                <Text style={styles.title}>School Management SaaS</Text>

                <Text style={styles.subtitle}>
                    Welcome to School Management Mobile App
                </Text>

                <ApiStatus />

                <StatusBar style="dark" />
            </View>
        </StoreProvider>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f8fafc",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#1d4ed8",
        textAlign: "center",
    },
    subtitle: {
        fontSize: 15,
        color: "#475569",
        marginTop: 12,
        textAlign: "center",
    },
});