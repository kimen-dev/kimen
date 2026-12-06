import { createHash } from 'node:crypto';

export function profileKeyHash(keys) {
  return createHash('sha256')
    .update([...keys].sort().join('\n'))
    .digest('hex');
}

function overrides(base, target) {
  return Object.fromEntries(
    Object.entries(target).filter(
      ([name, value]) => JSON.stringify(value) !== JSON.stringify(base[name]),
    ),
  );
}

const delta = (base, target) => [
  overrides(base.tokens, target.tokens),
  overrides(base.typography, target.typography),
];

function densityModeDeltas(variants, scheme) {
  const base = variants[`${scheme}/default/default`];
  const differences = {};
  for (const [id, current] of Object.entries(variants)) {
    const [currentScheme, density, mode] = id.split('/');
    if (currentScheme !== scheme) continue;
    const overlay = (profile) => delta(base, profile);
    const [densityTokens, densityType] = overlay(variants[`${scheme}/${density}/default`]);
    const [modeTokens, modeType] = overlay(variants[`${scheme}/default/${mode}`]);
    const layered = {
      tokens: { ...base.tokens, ...densityTokens, ...modeTokens },
      typography: { ...base.typography, ...densityType, ...modeType },
    };
    const entry =
      density === 'default' || mode === 'default' ? overlay(current) : delta(layered, current);
    if (entry.some((section) => Object.keys(section).length)) differences[id] = entry;
  }
  return differences;
}

export function splitThemeData(variants, owners, sections) {
  return sections.map((owner) => {
    const filtered = Object.fromEntries(
      Object.entries(variants).map(([id, value]) => [
        id,
        {
          tokens: Object.fromEntries(
            Object.entries(value.tokens).filter(([name]) => owners[name] === owner),
          ),
          typography: owner === 'semantic' ? value.typography : {},
        },
      ]),
    );
    const base = filtered['light/default/default'];
    return [
      owner,
      {
        base: [base.tokens, base.typography],
        dark: delta(base, filtered['dark/default/default']),
        profiles: {
          ...densityModeDeltas(filtered, 'light'),
          ...densityModeDeltas(filtered, 'dark'),
        },
      },
    ];
  });
}
