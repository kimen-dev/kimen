/** The UTF-8 length, including replacement characters for lone surrogates. */
export function utf8Bytes(text: string | undefined): number {
  if (text === undefined) return 0;
  let bytes = 0;
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}
