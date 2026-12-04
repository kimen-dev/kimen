const nativeTestConfig = require('../../packages/react-native/babel.config.cjs');

module.exports = (api) => {
  if (api.env('test')) return nativeTestConfig(api);
  return {
    presets: [
      // Resolve the preset owned by the pinned Expo SDK.
      require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] }),
    ],
  };
};
