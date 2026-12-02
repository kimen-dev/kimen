import { readFile } from 'node:fs/promises';

// eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only token resolution for generated outputs.
import { buildThemeTokenDefaults, splitTopLevel } from '../../../scripts/lib/css-token-surface.mjs';

export async function sceneThemes() {
  const sheets = new URL('../../tokens/dist/css/', import.meta.url);
  const [onmars, material3] = await Promise.all(
    ['tokens.css', 'tokens.material3.css'].map((file) => readFile(new URL(file, sheets), 'utf8')),
  );
  const defaults = buildThemeTokenDefaults({ onmars, material3 });
  const sceneTokens = [...defaults.keys()].filter((name) => name.startsWith('--ki-scene-'));
  return Object.fromEntries(
    ['onmars', 'material3'].map((theme) => [
      theme,
      Object.fromEntries(
        ['light', 'dark'].map((scheme) => {
          const cache = new Map();
          const resolve = (name) => {
            if (cache.has(name)) return cache.get(name);
            const declaration = defaults.get(name);
            if (!declaration) throw new Error(`Unknown storyboard token ${name}.`);
            const raw =
              (theme === 'material3' && declaration.material3Default) || declaration.default;
            let value = raw;
            if (value.startsWith('light-dark(')) {
              const branches = splitTopLevel(value.slice(11, -1), ',', name);
              value = branches[scheme === 'light' ? 0 : 1].trim();
            }
            value = value.replace(/var\((--ki-[\w-]+)\)/gu, (_, alias) => resolve(alias));
            if (value === 'currentColor') value = resolve('--ki-scene-surface');
            if (value.includes('var('))
              throw new Error(`Unresolved storyboard token ${name}: ${value}`);
            cache.set(name, value);
            return value;
          };
          return [
            scheme,
            Object.fromEntries(
              sceneTokens.map((name) => [name.slice('--ki-scene-'.length), resolve(name)]),
            ),
          ];
        }),
      ),
    ]),
  );
}
