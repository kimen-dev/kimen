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

// A composite's own theme group includes the source-role paint it renders itself.
// This keeps existing independent imports valid and projects the same colors,
// metrics and preference modes for built-in and compiled consumer themes. The web
// chart consumes the button and link tokens directly, so its group carries them too.
const presentationTokens = {
  'ki-calendar': /^ki-segmented-(?:track-(?:bg|gap|padding)|radius)$/u,
  'ki-chart':
    /^(?:ki-link-fg|ki-button-(?:border-width|font-family|font-weight|padding-block|xs-(?:height|radius|font-size|line-height|padding-inline)|quaternary-neutral-(?:rest|hover|active)-(?:bg|fg|border)))$/u,
  'ki-description-list': /^ki-(?:description-value-gap|list-item-primary-font-(?:size|weight))$/u,
  'ki-form':
    /^(?:ki-card-(?:bg|body-padding|border-color|border-width|radius)|ki-button-(?:md-.+|font-family|font-weight|justify-content|inline-size|padding-block|border-width|focus-ring-.+|(?:primary|secondary)-(?:neutral-.+|(?:rest|hover|active|disabled)-shadow|(?:hover|active)-overlay)))$/u,
  'ki-filter-bar':
    /^ki-input-(?:rest-(?:bg|fg|border|placeholder-fg)|focus-(?:bg|fg|placeholder-fg|ring-.+)|border-(?:inline|block)-(?:start|end)-width|radius|font-size(?:-touch)?|font-weight|padding-inline|line-height)$/u,
  'ki-show-more':
    /^ki-code-(?:bg|border(?:-width)?|radius|padding|font-family|font-size|line-height|fg|focus-(?:color|width))$/u,
  'ki-table':
    /^ki-checkbox-(?:control-size|border-width|radius|(?:checked|unchecked|indeterminate)-(?:rest|disabled)-(?:bg|fg|border))$/u,
};

export function isSharedPresentationToken(owner, name) {
  return presentationTokens[owner]?.test(name) ?? false;
}

export function splitThemeData(variants, owners, sections) {
  return sections.map((owner) => {
    const filtered = Object.fromEntries(
      Object.entries(variants).map(([id, value]) => [
        id,
        {
          tokens: Object.fromEntries(
            Object.entries(value.tokens).filter(
              ([name]) => owners[name] === owner || isSharedPresentationToken(owner, name),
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
