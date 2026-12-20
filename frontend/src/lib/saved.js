// The last things seen, kept on the phone so the app opens with something on screen at once, then updates it.
// Cleared at log out.
import AsyncStorage from "@react-native-async-storage/async-storage";

const key = (name) => `startsy.saved.${name}`;
const NAMES = ["me", "feed"];
export const saved = {
    get: (name) => AsyncStorage.getItem(key(name)).then((v) => (v ? JSON.parse(v) : null)).catch(() => null),
    set: (name, value) => AsyncStorage.setItem(key(name), JSON.stringify(value)).catch(() => {}),
    clear: () => AsyncStorage.multiRemove(NAMES.map(key)).catch(() => {}),
};
