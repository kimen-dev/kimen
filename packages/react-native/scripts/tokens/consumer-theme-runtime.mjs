import { createGroup as selectGroup, createTheme as selectTheme } from '../../src/theme-data.ts';

// The provider's existing built-in name and the external identity are independent.
export function createTheme(name, identity, data) {
  const select = selectTheme(name, data);
  return (options) => Object.freeze({ ...select(options), identity });
}

export function createGroup(name, identity, component, data) {
  return { ...selectGroup(name, component, data), identity };
}
