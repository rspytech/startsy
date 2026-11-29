// Back arrow + green title, the same look as the Settings screen header.
// Used on the create-post screens (Forum, Blog, Job Posting) so it is clear what you are creating
// and how to leave.
import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { useNavigation } from "@react-navigation/native";

export default function ScreenHeader({ title }) {
    const navigation = useNavigation();
    return (
        <View style={styles.row}>
            <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
                <FontAwesome6 name="chevron-left" size={25} color="#00DE62" style={styles.back} />
            </Pressable>
            <Text allowFontScaling={false} style={styles.title}>
                {title}
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingTop: 8, paddingBottom: 6 },
    back: { marginLeft: 6, marginTop: -8 },
    title: {
        fontSize: 30,
        lineHeight: 38, // this font's default line is much taller on SDK 58 and pushed the arrow off-centre
        fontWeight: "bold",
        color: "#00DE62",
        fontFamily: "myanmar",
        paddingLeft: 10,
    },
});
