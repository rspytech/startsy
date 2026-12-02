// Expo's standard setting, plus: release builds (APK) drop console.log calls (880 of them),
// which otherwise run on the phone and slow screens down. console.error and console.warn stay.
module.exports = function (api) {
    api.cache(true);
    return {
        presets: ["babel-preset-expo"],
        env: {
            production: {
                plugins: [["transform-remove-console", { exclude: ["error", "warn"] }]],
            },
        },
    };
};
