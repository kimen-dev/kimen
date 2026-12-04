const { getDefaultConfig } = require('expo/metro-config');
const { join } = require('node:path');

const config = getDefaultConfig(__dirname);
const entry = join(__dirname, 'index.ts');
const peers = /^(react|react-native|react-native-svg)(\/|$)/u;

// Keep one copy of each runtime peer when Metro follows workspace symlinks.
config.resolver.resolveRequest = (context, name, platform) =>
  context.resolveRequest(
    peers.test(name) ? { ...context, originModulePath: entry } : context,
    name,
    platform,
  );

module.exports = config;
