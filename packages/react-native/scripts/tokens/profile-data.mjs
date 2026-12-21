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

// The web chart consumes the button and link tokens directly. Project the
// small disclosure and link subset into the chart group as well, so existing
// standalone chart imports and compiled consumer themes keep working.
export function chartControlToken(name) {
  return (
    name === 'ki-link-fg' ||
    /^ki-button-(?:border-width|font-family|font-weight|padding-block|xs-(?:height|radius|font-size|line-height|padding-inline)|quaternary-neutral-(?:rest|hover|active)-(?:bg|fg|border))$/u.test(
      name,
    )
  );
}

export function splitThemeData(variants, owners, sections) {
  return sections.map((owner) => {
    const filtered = Object.fromEntries(
      Object.entries(variants).map(([id, value]) => [
        id,
        {
          tokens: Object.fromEntries(
            Object.entries(value.tokens).filter(
              ([name]) =>
                owners[name] === owner || (owner === 'ki-chart' && chartControlToken(name)),
            ),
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
