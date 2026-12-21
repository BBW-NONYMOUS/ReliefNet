const { getSentryExpoConfig } = require('@sentry/react-native/metro');
const { withNativeWind } = require('nativewind/metro');

const config = getSentryExpoConfig(__dirname);

// inlineRem: 16 makes Tailwind's default rem scales (used by the gluestack-ui
// components) resolve on the same 16px base as the px tokens in tailwind.config.js.
module.exports = withNativeWind(config, { input: './global.css', inlineRem: 16 });
