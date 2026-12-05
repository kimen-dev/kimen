/** Resolve the language of text within a named Blink subtree. */
export function ownedBlinkLanguage(
  tree: readonly string[],
  field: string,
  text: string,
  ownerRole: 'combobox' | 'region' | 'listBoxOption' = 'combobox',
): string | undefined {
  const ancestry: { depth: number; owned: boolean; language: string | undefined }[] = [];
  let valueLanguage: string | undefined;
  for (const line of tree) {
    const depth = /^\++/u.exec(line)?.[0].length ?? 0;
    while ((ancestry.at(-1)?.depth ?? -1) >= depth) ancestry.pop();
    const parent = ancestry.at(-1);
    // Blink serializes the language only where it differs from its parent.
    const language = / language='([^']*)'/u.exec(line)?.[1] ?? parent?.language;
    const role = /^\+*(?:id#=-?\d+ )?(\w+)/u.exec(line)?.[1];
    const matchesRole =
      ownerRole === 'combobox' ? role?.startsWith('comboBox') : role === ownerRole;
    const owner = matchesRole && line.includes(` name='${field}'`);
    const owned = owner || parent?.owned === true;
    if (owner && ownerRole === 'listBoxOption') return language;
    if (owner && line.includes(` value='${text}'`)) valueLanguage = language;
    if (owned && /^\+*(?:id#=-?\d+ )?staticText /u.test(line) && line.includes(` name='${text}'`)) {
      return language;
    }
    ancestry.push({ depth, owned, language });
  }
  return valueLanguage;
}
