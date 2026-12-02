const preset = require('@react-native/jest-preset');
const { paths } = require('./src/generated/shared-paths.json').compilerOptions;

const aliases = Object.fromEntries(
  Object.entries(paths).map(([name, [path]]) => [
    `^${name}$`,
    `<rootDir>/src/generated/${path.replaceAll(/\.d\.mts$/gu, '.mjs')}`,
  ]),
);
const native =
  '(?:(jest-)?react-native|@react-native(-community)?|@testing-library/react-native|test-renderer)';

module.exports = {
  preset: '@react-native/jest-preset',
  rootDir: __dirname,
  testMatch: ['<rootDir>/tests/**/*.test.tsx'],
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    '^@kimen/react-native/(.*)$': '<rootDir>/dist/$1.js',
    ...aliases,
    '^(\\.{1,2}/.*)\\.js$': '$1',
  },
  transform: {
    ...preset.transform,
    '^.+\\.[cm]?[jt]sx?$': ['babel-jest', { configFile: `${__dirname}/babel.config.cjs` }],
  },
  transformIgnorePatterns: [
    `node_modules/\\.pnpm/(?!(?:react-native(?:[-+@])|@react-native\\+|@testing-library\\+react-native@|test-renderer@))`,
    `node_modules/(?!\\.pnpm/|${native}(?:/|$)|@react-native/)`,
  ],
};
