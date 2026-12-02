export async function loadThemeFonts(): Promise<void> {
  const fonts = Array.from(document.fonts).filter((font) => !font.family.includes('Fallback'));
  await Promise.all(fonts.map((font) => font.load()));
  await document.fonts.ready;
}
