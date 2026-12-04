const nativeTestConfig = require('../../packages/react-native/babel.config.cjs');

module.exports = (api) => {
  if (api.env('test')) return nativeTestConfig(api);
  return {
    presets: [
      require.resolve('babel-preset-expo', { paths: [require.resolve('expo/package.json')] }),
    ],
  };
};
