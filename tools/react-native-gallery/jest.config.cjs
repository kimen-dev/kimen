const { dirname, join } = require('node:path');
const {
  moduleNameMapper,
  transformIgnorePatterns,
} = require('../../packages/react-native/jest.config.cjs');
const nativeDist = join(__dirname, '../../packages/react-native/dist');
const appNative = dirname(require.resolve('react-native/package.json'));

module.exports = {
  preset: '@react-native/jest-preset',
  restoreMocks: true,
  setupFilesAfterEnv: [
    '<rootDir>/tests/setup-animation.ts',
    '<rootDir>/tests/setup-diagnostics.ts',
  ],
  testMatch: ['<rootDir>/tests/**/*.test.tsx'],
  moduleNameMapper: {
    // Gallery imports resolve to the built package. Source aliases are local
    // to the library's tests and must keep that project's root directory.
    '^@babel/runtime/(.+)$': moduleNameMapper['^@babel/runtime/(.+)$'],
    '^@kimen/react-native/(.*)$': join(nativeDist, '$1.js'),
    '^react$': require.resolve('react'),
    '^react/(.*)$': join(__dirname, 'node_modules/react/$1'),
    // Keep the preset's native mock targets in the same peer installation as
    // the gallery. The workspace also installs a different React patch for the library.
    '^react-native/react-private-interface$': join(appNative, 'src/react-private-interface.js'),
    '^react-native/setup-env$': join(appNative, 'src/setup-env.js'),
    '^react-native($|/.*)': join(appNative, '$1'),
    '^react-native-svg$': require.resolve('react-native-svg'),
  },
  transformIgnorePatterns,
};
