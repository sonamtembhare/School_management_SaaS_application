import { Text, View, StyleSheet } from "react-native";
import { useGetHealthQuery } from "../lib/api";

export default function ApiStatus() {
    const { data, isLoading, isError } = useGetHealthQuery();

    if (isLoading) {
        return <Text style={styles.loading}>Connecting to Backend...</Text>;
    }

    if (isError) {
        return <Text style={styles.error}>Backend connection failed.</Text>;
    }

    return (
        <View style={styles.container}>
            <Text style={styles.success}>Backend Status: Connected</Text>
            <Text style={styles.message}>{data?.message}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 20,
        padding: 16,
        backgroundColor: "#dcfce7",
        borderRadius: 10,
    },
    success: {
        color: "#166534",
        fontWeight: "bold",
    },
    message: {
        color: "#166534",
        marginTop: 5,
    },
    loading: {
        marginTop: 20,
        color: "#64748b",
    },
    error: {
        marginTop: 20,
        color: "#dc2626",
    },
});