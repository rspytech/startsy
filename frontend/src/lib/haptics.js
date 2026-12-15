// Small vibrations that confirm an action, used sparingly so they keep meaning something:
//   tap()      a light tick: upvote, follow, chips and tabs, pull to refresh
//   success()  something you made went through: posted, sent, shipped, saved
//   warn()     a careful action is about to happen: delete, block, leave
//   error()    something did not work
// Phones without a vibration motor (or with haptics switched off) simply do nothing.
import * as Haptics from "expo-haptics";

const safe = (p) => p?.catch?.(() => {});
export const tap = () => safe(Haptics.selectionAsync());
export const press = () => safe(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const success = () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
export const warn = () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
export const error = () => safe(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
