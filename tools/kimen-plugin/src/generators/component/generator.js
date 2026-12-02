/**
 * Kimen component generator (constitution Art. X: deterministic scaffolding).
 * Component files live together, with separate token sources for both themes.
 * Gate, docs and package registration derive from those inputs.
 */
const path = require('node:path');
const { generateFiles, logger, names } = require('@nx/devkit');

const { sceneFacadeVariables } = require('./scene-facade.js');

const TAG_RE = /^ki-[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

module.exports = async function componentGenerator(tree, options) {
  const name = options.name;
  if (!TAG_RE.test(name)) {
    throw new Error(`Component tag must match ki-<lowercase> (got "${name}")`);
  }
  if (options.project === 'animation') {
    const explainer = name === 'ki-explainer';
    if (!explainer && !/^ki-scene-[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(name)) {
      throw new Error('Animation tag must be ki-explainer or match ki-scene-<id>');
    }
    const spec = options.spec;
    if (!/^[0-9]+-[a-z0-9-]+$/u.test(spec ?? '') || !tree.exists(`specs/${spec}/feature.feature`)) {
      throw new Error('Animation generation requires --spec with an existing feature contract');
    }
    const root = 'packages/animation';
    const dir = `${root}/src/components/${name}`;
    const id = explainer ? 'explainer' : name.slice('ki-scene-'.length);
    if (tree.children(dir).length || (!explainer && tree.exists(`${root}/src/scenes/${id}.ts`))) {
      throw new Error(`${name} already exists: components are never overwritten`);
    }
    const substitutions = {
      ...sceneFacadeVariables(id),
      name,
      id,
      spec,
      className: names(name).className,
      title: id
        .split('-')
        .map((word) => word[0].toUpperCase() + word.slice(1))
        .join(' '),
      specMarker: `// @spec:${spec}`,
      tmpl: '',
    };
    generateFiles(tree, path.join(__dirname, 'files-animation-component'), dir, substitutions);
    if (explainer) {
      generateFiles(tree, path.join(__dirname, 'files-animation-explainer'), dir, substitutions);
      return () =>
        logger.info(`Explainer scaffolded from ${spec}. Complete the player and run pnpm regen.`);
    }
    generateFiles(
      tree,
      path.join(__dirname, 'files-animation/scenes'),
      `${root}/src/scenes`,
      substitutions,
    );
    generateFiles(
      tree,
      path.join(__dirname, 'files-animation/tests'),
      `${root}/tests`,
      substitutions,
    );
    return () =>
      logger.info(
        `Scene ${name} scaffolded from ${spec}. Complete the definition and run pnpm regen.`,
      );
  }
  const dir = `packages/elements/src/components/${name}`;
  if (tree.children(dir).length > 0) {
    throw new Error(`${dir} already exists: components are never overwritten`);
  }
  const tokenName = name.slice(3);
  const tokenDir = 'packages/tokens/tokens/component';
  for (const suffix of ['tokens.json', 'material3.tokens.json']) {
    const tokenPath = `${tokenDir}/${tokenName}.${suffix}`;
    if (tree.exists(tokenPath)) {
      throw new Error(`${tokenPath} already exists: component tokens are never overwritten`);
    }
  }

  // Traceability marker (Art. II): tests declare the feature they trace with
  // a file-level `// @spec:<feature-dir>` marker (scripts/gates/check-traceability.sh).
  const specMarker = options.spec
    ? `// @spec:${options.spec}`
    : '// TODO(spec): add a marker such as @spec:NNN-ki-name for the approved feature (Art. II).';

  const substitutions = {
    name,
    className: names(name).className,
    tokenName,
    specMarker,
    tmpl: '',
  };
  generateFiles(tree, path.join(__dirname, 'files'), dir, substitutions);
  generateFiles(tree, path.join(__dirname, 'files-token'), tokenDir, substitutions);

  return () => {
    logger.info(`Component ${name} scaffolded. Next steps:`);
    logger.info(
      '  1. Replace TODO(spec) with the approved component contract and its scenario tests.',
    );
    logger.info('  2. Update the component fixtures, stories, docs and both theme token sources.');
    logger.info('  3. pnpm regen && bash scripts/gates/gates-suite.sh');
  };
};
