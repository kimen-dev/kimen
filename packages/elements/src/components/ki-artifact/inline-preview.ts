const POLICY = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:";
const DOCUMENT_START = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}">`;

export function inlinePreview(document: Document, source: string): string {
  // Template content is inert while parsing. Remove document navigation and
  // resource hints, which are outside the policy's subresource restrictions.
  const template = document.createElement('template');
  template.innerHTML = source;
  for (const element of template.content.querySelectorAll(
    'base, link, meta[http-equiv], a, area, animate, set, template[shadowrootmode]',
  )) {
    switch (element.localName) {
      case 'a':
      case 'area':
        element.removeAttribute('href');
        element.removeAttribute('xlink:href');
        break;
      case 'template':
        element.removeAttribute('shadowrootmode');
        break;
      default:
        element.remove();
    }
  }
  return DOCUMENT_START + template.innerHTML;
}
