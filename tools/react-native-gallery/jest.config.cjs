const { join } = require('node:path');
const {
  moduleNameMapper,
  transformIgnorePatterns,
} = require('../../packages/react-native/jest.config.cjs');
const nativeDist = join(__dirname, '../../packages/react-native/dist');

module.exports = {
  preset: '@react-native/jest-preset',
  testMatch: ['<rootDir>/tests/**/*.test.tsx'],
  moduleNameMapper: {
    ...moduleNameMapper,
    '^@kimen/react-native/(.*)$': join(nativeDist, '$1.js'),
    '^react$': require.resolve('react'),
    '^react/(.*)$': join(__dirname, 'node_modules/react/$1'),
    '^react-native$': require.resolve('react-native'),
    '^react-native-svg$': require.resolve('react-native-svg'),
  },
  transformIgnorePatterns,
};
