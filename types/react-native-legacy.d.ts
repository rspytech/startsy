// Type information for something compat/legacyWindow.js adds back at run time, so the type-check
// knows about it. React Native 0.88 (Expo SDK 58) removed StatusBar.setBackgroundColor; on Android
// compat/legacyWindow.js provides it again and points it at the coloured strip behind the status bar.
import "react-native";
import type { ColorValue } from "react-native";

declare module "react-native" {
    namespace StatusBar {
        function setBackgroundColor(color: ColorValue, animated?: boolean): void;
    }
}
