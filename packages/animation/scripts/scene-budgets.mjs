import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const source = fileURLToPath(new URL('../src/components/', import.meta.url));
const sceneTag = /^ki-scene-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
const packageNames = new Set(['@kimen/animation', '@kimen/catalog', '@kimen/adapter-a2ui']);

/** Follow static chunk dependencies and one lazy scene route per playback fixture. */
export function explainerTransfers(outputs, entry) {
  const lazy = new Set();
  function collect(path, chunks, discover) {
    if (chunks.has(path)) return;
    chunks.add(path);
    for (const dependency of outputs[path].imports) {
      if (dependency.external) continue;
      if (dependency.kind === 'dynamic-import') {
        if (discover) lazy.add(dependency.path);
      } else collect(dependency.path, chunks, discover);
    }
  }
  const registration = new Set();
  collect(entry, registration, true);
  const playback = [...lazy].map((path) => {
    const chunks = new Set(registration);
    collect(path, chunks, false);
    return [...chunks];
  });
  return { registration: [...registration], playback };
}

/** Add only the reviewed allowances relevant to a delivery surface. */
export function animationDeliveryBudget(scenes, scope, base, packageName) {
  const limits = { ...base };
  for (const { tag, metadata } of scenes) {
    if (scope !== 'loader' && packageName !== '@kimen/animation' && metadata.catalog !== true)
      continue;
    const delivery = metadata.sizeBudget?.inventory?.[scope];
    const allowance = packageName ? delivery?.[packageName] : delivery;
    for (const metric of Object.keys(base)) {
      if (!Number.isSafeInteger(allowance?.[metric]) || allowance[metric] < 0)
        throw new Error(
          `${tag} needs an inventory allowance for ${packageName ?? scope} ${metric}`,
        );
      limits[metric] += allowance[metric];
      if (!Number.isSafeInteger(limits[metric]))
        throw new Error(`${tag} exceeded the representable inventory budget`);
    }
  }
  return limits;
}

export function readAnimationScenes() {
  return readdirSync(source, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() && (entry.name === 'ki-explainer' || sceneTag.test(entry.name)),
    )
    .map(({ name: tag }) => ({
      tag,
      metadata: JSON.parse(readFileSync(join(source, tag, 'component.json'), 'utf8')),
    }));
}

/** Release build and verification read the same source allowances as the size gate. */
export function animationTarballBudget(packageName, base) {
  if (!packageNames.has(packageName)) return base;
  return animationDeliveryBudget(readAnimationScenes(), 'tarballs', base, packageName);
}
