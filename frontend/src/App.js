// The whole app: fonts, sign-in state, and which screens are open.
//   signed out          -> Welcome, Log in, Sign up, Reset password
//   signed in, profile  -> the profile steps of sign-up (step 2 and 3)
//   unfinished
//   signed in           -> the bottom tabs (Home, Messages, Notifications, Profile, Settings) and the screens
//                          opened from them
// Same rules as the website's AppLayout (website/src/components/Shell.jsx).
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { DarkTheme, NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Bell, Home as HomeIcon, MessageCircle, Settings as SettingsIcon, User } from "./components/icons";
import { AuthProvider, useAuth } from "./lib/auth";
import { api } from "./lib/api";
import { useChatUnread } from "./lib/live";
import { colors } from "./lib/theme";
import { Button, Empty, Logo, Screen, Spinner, T } from "./components/ui";
import TabBar from "./components/TabBar";
import Welcome from "./screens/Welcome";
import Login from "./screens/Login";
import Forgot from "./screens/Forgot";
import { AccountStep, ProfileSteps } from "./screens/Signup";
import Home from "./screens/Home";
import PostPage from "./screens/PostPage";
import Profile from "./screens/Profile";
import People from "./screens/People";
import Messages from "./screens/Messages";
import Chat from "./screens/Chat";
import NewGroup from "./screens/NewGroup";
import Notifications from "./screens/Notifications";
import Settings from "./screens/Settings";
import Hq from "./screens/hq/Hq";
import HqHome from "./screens/hq/HqHome";
import HqItem from "./screens/hq/HqItem";
import HqJoin from "./screens/hq/HqJoin";
import HqSetup from "./screens/hq/HqSetup";
import { AskProvider } from "./components/sheets";
import { registerForPush, useNotificationArrived, usePushTaps } from "./lib/push";

SplashScreen.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator();
const navigationRef = createNavigationContainerRef();
const Tabs = createBottomTabNavigator();

const theme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: colors.night, card: colors.night, primary: colors.go, text: colors.ink, border: colors.line },
};
const stackOptions = { headerShown: false, contentStyle: { backgroundColor: colors.night }, animation: "slide_from_right" };

function useNotificationCount() {
    const [n, setN] = useState(0);
    const load = () =>
        api("/notifications")
            .then((d) => setN(d.unread))
            .catch(() => {});
    return [n, load];
}

function MainTabs() {
    const { user } = useAuth();
    const unreadChats = useChatUnread();
    const [unread, loadUnread] = useNotificationCount();
    useEffect(() => {
        loadUnread();
    }, []);
    useNotificationArrived(loadUnread); // a phone notification arrived while the app is open
    return (
        <Tabs.Navigator
            tabBar={(props) => <TabBar {...props} />}
            screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.night } }}
            screenListeners={{ state: loadUnread }}
        >
            <Tabs.Screen name="Home" component={Home} options={{ title: "Home", icon: HomeIcon }} />
            <Tabs.Screen name="Messages" component={Messages} options={{ title: "Messages", icon: MessageCircle, badge: unreadChats }} />
            <Tabs.Screen name="Notifications" component={Notifications} options={{ title: "Notifications", icon: Bell, badge: unread }} />
            <Tabs.Screen name="Me" component={Profile} initialParams={{ username: user.username }} options={{ title: "Profile", icon: User }} />
            <Tabs.Screen name="Settings" component={Settings} options={{ title: "Settings", icon: SettingsIcon }} />
        </Tabs.Navigator>
    );
}

function Starting() {
    return (
        <View style={{ flex: 1, backgroundColor: colors.night, alignItems: "center", justifyContent: "center", gap: 24 }}>
            <Logo />
            <Spinner />
        </View>
    );
}

// A saved login exists but the server could not be reached.
function Offline() {
    const { retry, signOut } = useAuth();
    return (
        <Screen>
            <Empty title="No connection" action={<Button title="Try again" onPress={retry} />}>
                startsy could not be reached. Check your connection; the server can also take up to a minute to wake.
            </Empty>
            <Button variant="text" title="Log out" onPress={signOut} style={{ alignSelf: "center" }} />
        </Screen>
    );
}

function Root() {
    const { status, user } = useAuth();
    const ready = status === "in" && !!user?.profileComplete;
    // Signed in with a finished profile: ask once for notifications and tell the server this phone.
    useEffect(() => {
        if (ready) registerForPush();
    }, [ready, user?.id]);
    usePushTaps(navigationRef, ready);
    if (status === "loading") return <Starting />;
    if (status === "offline") return <Offline />;
    if (status === "out")
        return (
            <Stack.Navigator screenOptions={stackOptions}>
                <Stack.Screen name="Welcome" component={Welcome} />
                <Stack.Screen name="Login" component={Login} />
                <Stack.Screen name="Signup" component={AccountStep} />
                <Stack.Screen name="Forgot" component={Forgot} />
            </Stack.Navigator>
        );
    if (!user.profileComplete)
        return (
            <Stack.Navigator screenOptions={stackOptions}>
                <Stack.Screen name="ProfileSetup" component={ProfileSteps} />
            </Stack.Navigator>
        );
    return (
        <Stack.Navigator screenOptions={stackOptions}>
            <Stack.Screen name="Tabs" component={MainTabs} />
            <Stack.Screen name="Post" component={PostPage} />
            <Stack.Screen name="Profile" component={Profile} />
            <Stack.Screen name="People" component={People} />
            <Stack.Screen name="Chat" component={Chat} />
            <Stack.Screen name="NewGroup" component={NewGroup} />
            <Stack.Screen name="Hq" component={Hq} />
            <Stack.Screen name="HqHome" component={HqHome} />
            <Stack.Screen name="HqSetup" component={HqSetup} />
            <Stack.Screen name="HqJoin" component={HqJoin} />
            <Stack.Screen name="HqItem" component={HqItem} />
            <Stack.Screen name="ChangePassword" component={Forgot} />
        </Stack.Navigator>
    );
}

export default function App() {
    const [fontsLoaded] = useFonts({ Alata: require("../assets/fonts/Alata-Regular.ttf") });
    useEffect(() => {
        if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
    }, [fontsLoaded]);
    if (!fontsLoaded) return null;
    return (
        <AuthProvider>
            <AskProvider>
                <NavigationContainer theme={theme} ref={navigationRef}>
                    <StatusBar style="light" />
                    <Root />
                </NavigationContainer>
            </AskProvider>
        </AuthProvider>
    );
}
