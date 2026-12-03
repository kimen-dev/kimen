/** Read direct text without rendering or including authored elements in the description. */
export function readRichTooltipText(
  nodes: Iterable<{ readonly nodeName: string; readonly textContent: string | null }>,
): string {
  let text = '';
  for (const node of nodes) {
    if (node.nodeName === '#text') text += node.textContent ?? '';
  }
  return text.replace(/[\t\n\f\r ]+/gu, ' ').trim();
}
