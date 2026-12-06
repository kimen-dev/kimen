const { dirname, join } = require('node:path');
const preset = require('@react-native/jest-preset');
const babelRuntime = dirname(require.resolve('@babel/runtime/package.json'));
const { pattern } = require('./native-test-discovery.json');
const { paths } = require('./src/generated/shared-paths.json').compilerOptions;

const aliases = Object.fromEntries(
  Object.entries(paths).map(([name, [path]]) => [
    `^${name}$`,
    `<rootDir>/src/generated/${path.replaceAll(/\.d\.mts$/gu, '.mjs')}`,
  ]),
);
const transformedDependencies =
  '(?:(jest-)?react-native|@react-native(-community)?|@testing-library/react-native|test-renderer|zod)';

module.exports = {
  preset: '@react-native/jest-preset',
  rootDir: __dirname,
  // The preset's renderer has no native view to attach the scroll driver to.
  setupFilesAfterEnv: ['<rootDir>/tests/jest-animated-scroll.ts'],
  testMatch: [`<rootDir>/${pattern}`],
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    '^@babel/runtime/(.+)$': join(babelRuntime, '$1'),
    '^@kimen/react-native/(.*)$': '<rootDir>/dist/$1.js',
    ...aliases,
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transformIgnorePatterns: [
    `node_modules/\\.pnpm/(?!(?:react-native(?:[-+@])|@react-native\\+|@testing-library\\+react-native@|test-renderer@|zod@))`,
    `node_modules/(?!\\.pnpm/|${transformedDependencies}(?:/|$)|@react-native/)`,
  ],
};
