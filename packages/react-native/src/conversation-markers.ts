export const conversationMessage = /* @__PURE__ */ Symbol();

export const conversationMarkdown = /* @__PURE__ */ Symbol();

export function hasConversationMarker(type: unknown, marker: symbol): boolean {
  // React memo and forwardRef preserve the behavior of the wrapped component.
  while (type && typeof type === 'object') {
    const wrapper = type as { type?: unknown; render?: unknown };
    type = wrapper.type ?? wrapper.render;
  }
  return typeof type === 'function' && Object.hasOwn(type, marker);
}
