/**
 * Stops the page behind a modal from scrolling, keeping the room its scrollbar
 * takes. Each holder adopts its own sheet, so stacked modals can let go in any
 * order and the page's own styles are never touched.
 */
export function lockPageScroll(doc: Document): () => void {
  const view = doc.defaultView;
  if (!view) return () => undefined;
  const gutter =
    view.innerWidth > doc.documentElement.clientWidth ? ';scrollbar-gutter:stable!important' : '';
  const sheet = new view.CSSStyleSheet();
  sheet.replaceSync(`:root{overflow:hidden!important${gutter}}`);
  doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  return () => {
    doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((other) => other !== sheet);
  };
}
