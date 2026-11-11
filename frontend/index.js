// App entry point ("main" in package.json).
//
// The first import recreates how Android laid the app out before SDK 54 (see compat/legacyWindow.js).
// It has to run before any screen file is loaded, because the screens measure the window as soon as
// their file is loaded. The second import starts the app exactly as "expo-router/entry" did before.
import "./compat/legacyWindow";
import "expo-router/entry";
