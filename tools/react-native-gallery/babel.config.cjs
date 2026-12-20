const nativeTestConfig = require('../../packages/react-native/babel.config.cjs');

module.exports = (api) => {
  if (api.env('test')) {
    // The gallery runs the React Native that Expo Go ships, not the library's.
    // Codegen must come from the matching preset: 0.89's view configs read
    // internals that 0.88 does not export.
    const { plugins } = nativeTestConfig(api);
    return { presets: [require.resolve('@react-native/babel-preset')], plugins };
  }
  return {
    presets: [
      // Resolve the preset owned by the pinned Expo SDK.
      require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] }),
    ],
  };
};
