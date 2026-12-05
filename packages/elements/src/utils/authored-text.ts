/** Text authored directly in a host, including sources retained by scoped SSR. */
export function authoredText(node: Node): string {
  if (
    node.nodeType === Node.TEXT_NODE ||
    (node.nodeType === Node.ELEMENT_NODE &&
      (node as Element).getAttribute('data-ki-ssr-unassigned') === 'text')
  ) {
    return node.textContent ?? '';
  }
  return '';
}
