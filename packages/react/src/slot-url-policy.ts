const urlAttributes = new Set(
  'action archive background cite classid code codebase data dynsrc formaction href icon itemid itemtype longdesc lowsrc manifest ping pluginspage poster profile src srcset imagesrcset usemap xlink:href'.split(
    ' ',
  ),
);

function executableDestination(value: string, image: boolean): boolean {
  const url = URL.parse(value, 'https://ssr.invalid/');
  if (url?.protocol === 'javascript:' || url?.protocol === 'vbscript:') return true;
  if (url?.protocol !== 'data:') return false;
  const mime = url.pathname.split(/[;,]/u, 1)[0]?.trim().toLowerCase() ?? '';
  // SVG images are inert in an image request but can run code as a document.
  if (image && mime === 'image/svg+xml') return false;
  return /(?:html|xml|svg|javascript|ecmascript)/u.test(mime);
}

/** Apply the browser's URL parser to URL-bearing intrinsic slot attributes. */
export function hasExecutableSlotUrl(tag: string, attribute: string, value: string): boolean {
  const name = attribute.toLowerCase();
  if (!urlAttributes.has(name)) return false;
  const image = tag === 'img' || tag === 'image' || name === 'poster';
  if (name === 'srcset' || name === 'imagesrcset')
    return value.split(',').some((item) => executableDestination(item, image));
  if (name === 'ping' || name === 'itemtype' || name === 'archive')
    return value.split(/\s+/u).some((item) => executableDestination(item, image));
  return executableDestination(value, image);
}
