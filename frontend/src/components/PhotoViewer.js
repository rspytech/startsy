// A post's photos full screen: tap a photo in a post to open it, swipe sideways between photos, tap X (or the
// phone's back button) to close. The website shows photos at full size in the page instead.
import React, { useState } from "react";
import { Dimensions, FlatList, Image, Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../lib/theme";
import { X } from "./icons";
import { T } from "./ui";

export default function PhotoViewer({ photos, start = 0, onClose }) {
    const insets = useSafeAreaInsets();
    const [index, setIndex] = useState(start);
    const { width, height } = Dimensions.get("screen");
    if (!photos) return null;
    return (
        <Modal visible transparent={false} animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
            <View style={{ flex: 1, backgroundColor: "#000" }}>
                <FlatList
                    data={photos}
                    horizontal
                    pagingEnabled
                    initialScrollIndex={start}
                    getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                    showsHorizontalScrollIndicator={false}
                    keyExtractor={(src, i) => `${i}-${src}`}
                    onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                    renderItem={({ item }) => (
                        <View style={{ width, height, alignItems: "center", justifyContent: "center" }}>
                            <Image source={{ uri: item }} style={{ width, height: height * 0.85 }} resizeMode="contain" accessibilityLabel="Photo" />
                        </View>
                    )}
                />
                <View style={{ position: "absolute", top: insets.top + 8, left: 16, right: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <T style={{ color: colors.soft, fontSize: 13, lineHeight: 18 }}>{photos.length > 1 ? `${index + 1} / ${photos.length}` : ""}</T>
                    <Pressable
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Close photo"
                        hitSlop={8}
                        style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(30,32,32,0.8)" }}
                    >
                        <X size={22} color={colors.ink} />
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
}
