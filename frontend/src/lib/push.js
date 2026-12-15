// Phone notifications. The website's server sends them through Expo's push service (web-backend
// services/push.js) for comments, replies, new followers, HQ news and chat messages.
//   registerForPush()   after sign-in: asks for permission once, then tells the server this phone's token
//   unregisterPush()    at log out: the server stops sending to this phone
//   usePushTaps(nav)    opening a notification opens the right screen (also when it started the app)
//   setOpenChat(id)     while a chat is on screen, its own messages do not pop up on top of it
// Note: Expo Go on Android cannot receive push notifications (since SDK 53); they need a real APK build.
import { useEffect } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { api } from "./api";
import { colors } from "./theme";

let token = null;
let openChat = null;
export const setOpenChat = (id) => (openChat = id);

// Shown while the app is open too, except a message for the chat you are reading.
Notifications.setNotificationHandler({
    handleNotification: async (n) => {
        const d = n.request.content.data || {};
        const quiet = d.kind === "message" && d.chatId === openChat;
        return { shouldShowBanner: !quiet, shouldShowList: !quiet, shouldPlaySound: !quiet, shouldSetBadge: false };
    },
});

async function setUpChannel() {
    if (Platform.OS !== "android") return;
    await Notifications.setNotificationChannelAsync("default", {
        name: "startsy",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: colors.go,
    });
}

export async function registerForPush() {
    try {
        if (!Device.isDevice) return null; // emulators have no push service
        await setUpChannel();
        let { status } = await Notifications.getPermissionsAsync();
        if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
        if (status !== "granted") return null;
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
        await api("/me/push-token", { method: "POST", body: { token } });
        return token;
    } catch {
        return null; // Expo Go on Android, no Google Play services, or no connection: the app works without it
    }
}

export async function unregisterPush() {
    if (!token) return;
    const t = token;
    token = null;
    await api("/me/push-token", { method: "DELETE", body: { token: t } }).catch(() => {});
}

// Which screen a notification opens. Same targets as the Notifications screen.
function route(d) {
    if (d.kind === "message" && d.chatId) return ["Chat", { id: d.chatId }];
    if (d.postId) return ["Post", { id: d.postId }];
    if (d.username) return ["Profile", { username: d.username }];
    if (d.hqId && d.itemId) return ["HqItem", { id: d.hqId, itemId: d.itemId }];
    if (d.hqId) return d.type === "hq_invite" ? ["HqHome", {}] : ["Hq", { id: d.hqId, tab: d.type === "hq_added" ? "team" : undefined }];
    return ["Tabs", { screen: "Notifications" }];
}

export function usePushTaps(navigationRef, ready) {
    useEffect(() => {
        if (!ready) return;
        const open = (response) => {
            const d = response?.notification?.request?.content?.data;
            if (!d || !navigationRef.isReady()) return;
            navigationRef.navigate(...route(d));
        };
        Notifications.getLastNotificationResponseAsync()
            .then((r) => {
                if (r) {
                    open(r);
                    Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
                }
            })
            .catch(() => {});
        const sub = Notifications.addNotificationResponseReceivedListener(open);
        return () => sub.remove();
    }, [ready]);
}

// Runs fn when a notification arrives while the app is open (to refresh the unread dots).
export function useNotificationArrived(fn) {
    useEffect(() => {
        const sub = Notifications.addNotificationReceivedListener(() => fn());
        return () => sub.remove();
    }, []);
}
