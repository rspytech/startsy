// Puts back `InteractionManager`, which React Native 0.88 (Expo SDK 58) removed.
//
// Three screens (CHATSCREEN.js, GROUPCHATSCREEN.js, ReactBottomsheet.js) and the card-swipe library
// used on the Card screens (react-native-deck-swiper, when a card stack closes) still call
// `InteractionManager.runAfterInteractions(...)`. On 0.88 that call would crash the app.
//
// This stand-in keeps what the app relied on: the task runs shortly after the current work, on the
// next turn of the event loop (React Native 0.81's version did the same when nothing was animating
// through the old animation-handle system, which nothing in this app uses). index.js loads this file
// before any screen. See docs/SDK_UPGRADE_LOG.md, stage 2.

const ReactNative = require("react-native");

function runTask(task) {
    if (typeof task === "function") {
        return task();
    }
    if (task && typeof task.run === "function") {
        return task.run();
    }
    if (task && typeof task.gen === "function") {
        return task.gen();
    }
    return undefined;
}

const InteractionManager = {
    Events: {
        interactionStart: "interactionStart",
        interactionComplete: "interactionComplete",
    },

    runAfterInteractions(task) {
        let cancelled = false;
        let timer = null;
        const promise = new Promise((resolve, reject) => {
            timer = setTimeout(() => {
                if (cancelled) {
                    return;
                }
                try {
                    Promise.resolve(runTask(task)).then(resolve, reject);
                } catch (error) {
                    reject(error);
                }
            }, 0);
        });
        return {
            then: promise.then.bind(promise),
            done: (...args) => promise.then(...args),
            cancel() {
                cancelled = true;
                clearTimeout(timer);
            },
        };
    },

    // The old "interaction handle" functions did not delay anything unless something held a handle;
    // nothing in this app does, so they are kept as harmless no-ops.
    createInteractionHandle() {
        return 1;
    },
    clearInteractionHandle() {},
    setDeadline() {},
    addListener() {
        return { remove() {} };
    },
};

let alreadyThere = false;
try {
    alreadyThere = typeof ReactNative.InteractionManager?.runAfterInteractions === "function";
} catch (error) {
    // In development React Native 0.88 throws "InteractionManager has been removed" when it is read.
    alreadyThere = false;
}

if (!alreadyThere) {
    Object.defineProperty(ReactNative, "InteractionManager", {
        configurable: true,
        enumerable: true,
        value: InteractionManager,
    });
}

export default InteractionManager;
