// Adds the Google Maps key for Android builds without putting it in git.
// Set GOOGLE_MAPS_ANDROID_API_KEY in .env (local) and as an EAS environment variable (builds).
// Optional: without a key, Android uses the free OpenStreetMap picker (LeafletMap) instead (extra.androidMapsEnabled).
const key = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

module.exports = ({ config }) => ({
    ...config,
    extra: { ...(config.extra ?? {}), androidMapsEnabled: !!key },
    plugins: [
        ...(config.plugins ?? []),
        ['react-native-maps', { androidGoogleMapsApiKey: key }],
    ],
});
