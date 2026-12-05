export const menuItemType = /* @__PURE__ */ Symbol();

export function isMenuItemType(type: unknown): boolean {
  return typeof type === 'function' && Object.hasOwn(type, menuItemType);
}
