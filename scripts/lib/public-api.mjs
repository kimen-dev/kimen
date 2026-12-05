import { isDeepStrictEqual } from 'node:util';

import { canonicalJson, canonicalJsonSha256 } from './canonical-json.mjs';
import {
  hasCompatibleClassAddition,
  hasCompatibleElementsClassAddition,
  hasCompatibleElementsNamespaceAddition,
  hasCompatibleInterfaceAddition,
  projectInterfaceMembers,
} from './public-api-namespaces.mjs';

const RELEASE_RANK = Object.freeze({ patch: 0, minor: 1, major: 2 });
const SNAPSHOT_SCHEMA_VERSION = 1;
const FINGERPRINT_DECLARATION_VERSION = 2;
const DECLARATION_SCHEMA_VERSION = 3;
const SHA256_PATTERN = /^[0-9a-f]{64}$/u;
const ELEMENTS_PACKAGE = '@kimen/elements';
const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const PACKAGE_KEYS = new Set([
  'version',
  'exports',
  'modules',
  'components',
  'rootSymbols',
  'tokens',
  'stylesheets',
]);
const COMPONENT_FACETS = new Set([
  'properties',
  'attributes',
  'events',
  'methods',
  'slots',
  'parts',
  'cssProperties',
]);

function assertRecord(value, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object`);
  }
  return value;
}

function assertNullableString(value, label) {
  if (value !== null && (typeof value !== 'string' || value.trim() === '')) {
    throw new TypeError(`${label} must be null or a non-empty string`);
  }
}

function parseSemver(value, label) {
  if (typeof value !== 'string') {
    throw new TypeError(`${label} must be a semantic version`);
  }
  const match = SEMVER_PATTERN.exec(value);
  if (!match) {
    throw new TypeError(`${label} must be a semantic version`);
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] ?? null,
  };
}

function exportTarget(entry, label) {
  const record = assertRecord(entry, label);
  if (typeof record.target !== 'string' || record.target.trim() === '') {
    throw new TypeError(`${label}.target must be a non-empty string`);
  }
  if (!Object.hasOwn(record, 'deprecatedSince') || !Object.hasOwn(record, 'replacement')) {
    throw new TypeError(`${label} must carry deprecatedSince and replacement metadata`);
  }
  assertNullableString(record.deprecatedSince, `${label}.deprecatedSince`);
  assertNullableString(record.replacement, `${label}.replacement`);
  if (record.deprecatedSince !== null) {
    parseSemver(record.deprecatedSince, `${label}.deprecatedSince`);
  }
  return record.target;
}

function matchExportPattern(exports, publicSubpath) {
  const matches = [];
  for (const [key, entry] of Object.entries(exports)) {
    const firstStar = key.indexOf('*');
    if (firstStar === -1 || firstStar !== key.lastIndexOf('*')) continue;
    const prefix = key.slice(0, firstStar);
    const suffix = key.slice(firstStar + 1);
    if (!publicSubpath.startsWith(prefix) || !publicSubpath.endsWith(suffix)) continue;
    const matched = publicSubpath.slice(prefix.length, publicSubpath.length - suffix.length);
    if (matched === '') continue;
    const target = exportTarget(entry, `export ${key}`);
    if (target.indexOf('*') === -1 || target.indexOf('*') !== target.lastIndexOf('*')) continue;
    const wildcardIndex = target.indexOf('*');
    matches.push({
      key,
      target: `${target.slice(0, wildcardIndex)}${matched}${target.slice(wildcardIndex + 1)}`,
      specificity: prefix.length + suffix.length,
    });
  }
  matches.sort(
    (left, right) => right.specificity - left.specificity || left.key.localeCompare(right.key),
  );
  return matches[0]?.target ?? null;
}

function resolveExportTarget(exports, publicSubpath) {
  if (Object.hasOwn(exports, publicSubpath)) {
    return exportTarget(exports[publicSubpath], `export ${publicSubpath}`);
  }
  return matchExportPattern(exports, publicSubpath);
}

function validateRootSymbols(packageName, packageSurface) {
  const exports = assertRecord(packageSurface.exports, `${packageName}.exports`);
  for (const [subpath, entry] of Object.entries(exports)) {
    exportTarget(entry, `${packageName}.exports.${subpath}`);
  }

  const rootSymbols = packageSurface.rootSymbols ?? {};
  assertRecord(rootSymbols, `${packageName}.rootSymbols`);
  for (const [symbol, value] of Object.entries(rootSymbols)) {
    const entry = assertRecord(value, `${packageName}.rootSymbols.${symbol}`);
    if (typeof entry.target !== 'string' || entry.target.trim() === '') {
      throw new TypeError(`${symbol} target must be a non-empty string`);
    }
    if (typeof entry.deprecatedSince !== 'string' || entry.deprecatedSince.trim() === '') {
      throw new TypeError(`${symbol} must be deprecated with deprecatedSince metadata`);
    }
    parseSemver(entry.deprecatedSince, `${symbol}.deprecatedSince`);
    if (typeof entry.replacement !== 'string' || entry.replacement.trim() === '') {
      throw new TypeError(`${symbol} must name a direct-subpath replacement`);
    }

    const packagePrefix = `${packageName}/`;
    if (!entry.replacement.startsWith(packagePrefix)) {
      throw new TypeError(`${symbol} replacement must be a direct ${packageName} subpath export`);
    }
    const replacementSuffix = entry.replacement.slice(packagePrefix.length);
    const segments = replacementSuffix.split('/');
    if (
      replacementSuffix === '' ||
      replacementSuffix.includes('*') ||
      segments.some((segment) => segment === '' || segment === '.' || segment === '..')
    ) {
      throw new TypeError(`${symbol} replacement must be a concrete direct subpath export`);
    }
    const publicSubpath = `./${replacementSuffix}`;
    const resolvedTarget = resolveExportTarget(exports, publicSubpath);
    const targetAlreadyExported = Object.entries(exports).some(
      ([subpath, exportEntry]) =>
        !subpath.includes('*') && exportTarget(exportEntry, `export ${subpath}`) === entry.target,
    );
    if (resolvedTarget !== null && resolvedTarget !== entry.target) {
      throw new TypeError(
        `${symbol} replacement ${entry.replacement} must resolve to its declared export target`,
      );
    }
    if (resolvedTarget === null && targetAlreadyExported) {
      throw new TypeError(
        `${symbol} replacement ${entry.replacement} does not name the export for its target`,
      );
    }
  }
}

function validateModules(packageName, packageSurface) {
  if (packageSurface.modules === undefined) return;
  const modules = assertRecord(packageSurface.modules, `${packageName}.modules`);
  for (const [subpath, value] of Object.entries(modules)) {
    const module = assertRecord(value, `${packageName}.modules.${subpath}`);
    if (typeof module.target !== 'string' || module.target.trim() === '') {
      throw new TypeError(`${packageName}.modules.${subpath}.target must be a non-empty string`);
    }
    if (module.declaration !== null && typeof module.declaration !== 'string') {
      throw new TypeError(`${packageName}.modules.${subpath}.declaration must be null or a string`);
    }
    const symbols = assertRecord(module.symbols, `${packageName}.modules.${subpath}.symbols`);
    for (const [symbolName, symbolValue] of Object.entries(symbols)) {
      const symbol = assertRecord(
        symbolValue,
        `${packageName}.modules.${subpath}.symbols.${symbolName}`,
      );
      if (!Array.isArray(symbol.kinds) || symbol.kinds.length === 0) {
        throw new TypeError(
          `${packageName}.modules.${subpath}.${symbolName}.kinds must be an array`,
        );
      }
      if (typeof symbol.signature !== 'string' || symbol.signature.trim() === '') {
        throw new TypeError(
          `${packageName}.modules.${subpath}.${symbolName}.signature must be non-empty`,
        );
      }
    }
  }
}

function validateTagSheets(packageName, subpath, value) {
  const sheets = assertRecord(value, `${packageName}.stylesheets.${subpath}.sheets`);
  if (Object.keys(sheets).length === 0) {
    throw new TypeError(`${packageName}.stylesheets.${subpath}.sheets must not be empty`);
  }
  for (const [tag, sheet] of Object.entries(sheets)) {
    if (!/^ki-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(tag)) {
      throw new TypeError(`${packageName}.stylesheets.${subpath} has invalid tag sheet ${tag}`);
    }
    const tokens = assertRecord(
      sheet,
      `${packageName}.stylesheets.${subpath}.sheets.${tag}`,
    ).tokens;
    if (
      !Array.isArray(tokens) ||
      tokens.some((token) => !/^--ki-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(token)) ||
      new Set(tokens).size !== tokens.length
    ) {
      throw new TypeError(
        `${packageName}.stylesheets.${subpath}.sheets.${tag}.tokens must list unique token names`,
      );
    }
  }
}

function validateStylesheets(packageName, packageSurface) {
  if (packageSurface.stylesheets === undefined) return;
  const stylesheets = assertRecord(packageSurface.stylesheets, `${packageName}.stylesheets`);
  for (const [subpath, value] of Object.entries(stylesheets)) {
    const stylesheet = assertRecord(value, `${packageName}.stylesheets.${subpath}`);
    if (typeof stylesheet.target !== 'string' || stylesheet.target.trim() === '') {
      throw new TypeError(`${packageName}.stylesheets.${subpath}.target must be non-empty`);
    }
    const exportedTarget = resolveExportTarget(packageSurface.exports, subpath);
    if (exportedTarget !== stylesheet.target) {
      throw new TypeError(
        `${packageName}.stylesheets.${subpath}.target must match its public export`,
      );
    }
    // The opt-in style contracts consume tokens and publish no token contexts.
    if (stylesheet.pageContract === true || stylesheet.anchorButton === true) {
      if (stylesheet.contexts !== undefined) {
        throw new TypeError(
          `${packageName}.stylesheets.${subpath} is a style contract and must publish no token contexts`,
        );
      }
      // The first anchor button snapshot had only the stylesheet marker.
      if (stylesheet.anchorButton === true && stylesheet.attributeValues !== undefined) {
        const path = `${packageName}.stylesheets.${subpath}.attributeValues`;
        for (const [name, values] of Object.entries(
          assertRecord(stylesheet.attributeValues, path),
        )) {
          if (
            !/^data-ki-[a-z-]+$/u.test(name) ||
            !Array.isArray(values) ||
            values.some((value) => typeof value !== 'string' || !/^[\w-]+$/u.test(value)) ||
            new Set(values).size !== values.length
          ) {
            throw new TypeError(`${path}.${name} must list unique attribute values`);
          }
        }
      }
      continue;
    }
    // Spec 166's per-tag sheets carry a token list per tag instead of values:
    // every declaration in them is the default stylesheet's own, which the
    // stylesheet surface proves while it builds them.
    if (stylesheet.sheets !== undefined) {
      if (stylesheet.contexts !== undefined) {
        throw new TypeError(
          `${packageName}.stylesheets.${subpath} publishes tag sheets and must publish no token contexts`,
        );
      }
      validateTagSheets(packageName, subpath, stylesheet.sheets);
      continue;
    }
    const contexts = assertRecord(
      stylesheet.contexts,
      `${packageName}.stylesheets.${subpath}.contexts`,
    );
    if (Object.keys(contexts).length === 0) {
      throw new TypeError(`${packageName}.stylesheets.${subpath}.contexts must not be empty`);
    }
    for (const [contextName, values] of Object.entries(contexts)) {
      if (contextName.trim() === '') {
        throw new TypeError(
          `${packageName}.stylesheets.${subpath} context names must be non-empty`,
        );
      }
      const tokens = assertRecord(
        values,
        `${packageName}.stylesheets.${subpath}.contexts.${contextName}`,
      );
      for (const [tokenName, tokenValue] of Object.entries(tokens)) {
        if (!/^--ki-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(tokenName)) {
          throw new TypeError(
            `${packageName}.stylesheets.${subpath} has invalid token ${tokenName}`,
          );
        }
        if (typeof tokenValue !== 'string' || tokenValue.trim() === '') {
          throw new TypeError(
            `${packageName}.stylesheets.${subpath}.${contextName}.${tokenName} must be non-empty`,
          );
        }
      }
    }
  }
}

function validateSurface(surface, label = 'surface') {
  const record = assertRecord(surface, label);
  const packages = assertRecord(record.packages, `${label}.packages`);
  if (!Array.isArray(record.browserBaseline)) {
    throw new TypeError(`${label}.browserBaseline must be an array`);
  }
  const browsers = new Set();
  for (const browser of record.browserBaseline) {
    if (typeof browser !== 'string' || browser.trim() === '') {
      throw new TypeError(`${label}.browserBaseline entries must be non-empty strings`);
    }
    if (browsers.has(browser)) {
      throw new TypeError(`${label}.browserBaseline must not contain duplicate ${browser}`);
    }
    browsers.add(browser);
  }

  for (const [packageName, value] of Object.entries(packages)) {
    const packageSurface = assertRecord(value, `${label}.packages.${packageName}`);
    parseSemver(packageSurface.version, `${packageName}.version`);
    validateRootSymbols(packageName, packageSurface);
    validateModules(packageName, packageSurface);
    validateStylesheets(packageName, packageSurface);
    if (packageSurface.components !== undefined) {
      assertRecord(packageSurface.components, `${packageName}.components`);
    }
    if (packageSurface.tokens !== undefined) {
      assertRecord(packageSurface.tokens, `${packageName}.tokens`);
    }
  }
  return record;
}

function normalizeSurface(surface) {
  const normalized = JSON.parse(canonicalJson(surface));
  validateSurface(normalized);
  normalized.browserBaseline.sort((left, right) => left.localeCompare(right));
  return JSON.parse(canonicalJson(normalized));
}

function validateSnapshot(snapshot, label) {
  const record = assertRecord(snapshot, `${label} snapshot`);
  if (record.schemaVersion !== SNAPSHOT_SCHEMA_VERSION) {
    throw new TypeError(`${label} snapshot schemaVersion must be ${SNAPSHOT_SCHEMA_VERSION}`);
  }
  validateSurface(record.surface, `${label} surface`);
  if (typeof record.surfaceSha256 !== 'string' || !/^[0-9a-f]{64}$/.test(record.surfaceSha256)) {
    throw new TypeError(`${label} surfaceSha256 digest must be 64 lowercase hexadecimal digits`);
  }
  if (canonicalJsonSha256(record.surface) !== record.surfaceSha256) {
    throw new Error(`${label} surfaceSha256 digest does not match its canonical surface`);
  }
  return record;
}

function changedUnknownKeys(before, after, knownKeys, path, addChange, packageName = null) {
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!knownKeys.has(key) && !isDeepStrictEqual(before[key], after[key])) {
      addChange('major', [...path, key], 'unknown', packageName);
    }
  }
}

function simpleUnion(type) {
  if (typeof type !== 'string') return null;
  const members = type.split('|').map((member) => member.trim());
  if (
    members.some(
      (member) =>
        member === '' ||
        !/^(?:'[^']*'|"[^"]*"|-?(?:0|[1-9]\d*)(?:\.\d+)?|true|false|null|undefined|[A-Za-z_$][\w$]*)$/.test(
          member,
        ),
    )
  ) {
    return null;
  }
  return new Set(members);
}

function classifyTypeChange(before, after) {
  const beforeMembers = simpleUnion(before);
  const afterMembers = simpleUnion(after);
  if (beforeMembers && afterMembers) {
    const beforeInAfter = [...beforeMembers].every((member) => afterMembers.has(member));
    const afterInBefore = [...afterMembers].every((member) => beforeMembers.has(member));
    if (beforeInAfter && afterInBefore) return 'patch';
    if (beforeInAfter) return 'minor';
  }
  return 'major';
}

function compareEntry(
  before,
  after,
  path,
  addChange,
  packageName,
  { ignoreTypeDefault = false } = {},
) {
  const knownKeys = new Set([
    'type',
    'default',
    'required',
    'description',
    'deprecatedSince',
    'replacement',
    'target',
    'signature',
    'parameters',
  ]);
  if (!isDeepStrictEqual(before.description, after.description)) {
    addChange('patch', [...path, 'description'], 'documentation', packageName);
  }
  if (!ignoreTypeDefault && !isDeepStrictEqual(before.type, after.type)) {
    addChange(classifyTypeChange(before.type, after.type), [...path, 'type'], 'type', packageName);
  }
  if (!ignoreTypeDefault && !isDeepStrictEqual(before.default, after.default)) {
    addChange('major', [...path, 'default'], 'default', packageName);
  }
  if (!isDeepStrictEqual(before.required, after.required)) {
    addChange(
      before.required === true && after.required === false ? 'minor' : 'major',
      [...path, 'required'],
      'requiredness',
      packageName,
    );
  }
  if (!isDeepStrictEqual(before.target, after.target)) {
    addChange('major', [...path, 'target'], 'target', packageName);
  }
  for (const contractKey of ['signature', 'parameters']) {
    if (isDeepStrictEqual(before[contractKey], after[contractKey])) continue;
    const enriched = before[contractKey] === undefined && after[contractKey] !== undefined;
    addChange(
      enriched ? 'patch' : 'major',
      [...path, contractKey],
      enriched ? 'contract-enrichment' : 'signature',
      packageName,
    );
  }
  for (const metadata of ['deprecatedSince', 'replacement']) {
    if (isDeepStrictEqual(before[metadata], after[metadata])) continue;
    const introduced =
      (before[metadata] === null || before[metadata] === undefined) &&
      typeof after[metadata] === 'string' &&
      after[metadata].trim() !== '';
    addChange(introduced ? 'minor' : 'major', [...path, metadata], 'deprecation', packageName);
  }
  changedUnknownKeys(before, after, knownKeys, path, addChange, packageName);
}

function compareEntryMap(before, after, path, packageName, addChange, removals, options = {}) {
  const beforeMap = assertRecord(before ?? {}, `${path.join('.')} baseline`);
  const afterMap = assertRecord(after ?? {}, `${path.join('.')} candidate`);
  for (const key of new Set([...Object.keys(beforeMap), ...Object.keys(afterMap)])) {
    const entryPath = [...path, key];
    if (!Object.hasOwn(afterMap, key)) {
      addChange('major', entryPath, 'removed', packageName);
      removals.push({ path: entryPath.join('.'), packageName, entry: beforeMap[key] });
    } else if (!Object.hasOwn(beforeMap, key)) {
      const entry = assertRecord(afterMap[key], `${entryPath.join('.')} candidate`);
      addChange(entry.required === true ? 'major' : 'minor', entryPath, 'added', packageName);
    } else {
      compareEntry(
        assertRecord(beforeMap[key], `${entryPath.join('.')} baseline`),
        assertRecord(afterMap[key], `${entryPath.join('.')} candidate`),
        entryPath,
        addChange,
        packageName,
        options,
      );
    }
  }
}

function compareComponents(before, after, path, packageName, addChange, removals) {
  const beforeComponents = assertRecord(before ?? {}, `${path.join('.')} baseline`);
  const afterComponents = assertRecord(after ?? {}, `${path.join('.')} candidate`);
  for (const tag of new Set([...Object.keys(beforeComponents), ...Object.keys(afterComponents)])) {
    const componentPath = [...path, tag];
    if (!Object.hasOwn(afterComponents, tag)) {
      addChange('major', componentPath, 'removed', packageName);
      removals.push({ path: componentPath.join('.'), packageName, entry: beforeComponents[tag] });
      continue;
    }
    if (!Object.hasOwn(beforeComponents, tag)) {
      addChange('minor', componentPath, 'added', packageName);
      continue;
    }
    const beforeComponent = assertRecord(
      beforeComponents[tag],
      `${componentPath.join('.')} baseline`,
    );
    const afterComponent = assertRecord(
      afterComponents[tag],
      `${componentPath.join('.')} candidate`,
    );
    if (!isDeepStrictEqual(beforeComponent.description, afterComponent.description)) {
      addChange('patch', [...componentPath, 'description'], 'documentation', packageName);
    }
    for (const facet of COMPONENT_FACETS) {
      compareEntryMap(
        beforeComponent[facet],
        afterComponent[facet],
        [...componentPath, facet],
        packageName,
        addChange,
        removals,
      );
    }
    changedUnknownKeys(
      beforeComponent,
      afterComponent,
      new Set(['description', ...COMPONENT_FACETS]),
      componentPath,
      addChange,
      packageName,
    );
  }
}

function compareRootSymbols(before, after, path, packageName, addChange, removals, newRootSymbols) {
  const beforeSymbols = assertRecord(before ?? {}, `${path.join('.')} baseline`);
  const afterSymbols = assertRecord(after ?? {}, `${path.join('.')} candidate`);
  for (const symbol of new Set([...Object.keys(beforeSymbols), ...Object.keys(afterSymbols)])) {
    const symbolPath = [...path, symbol];
    if (!Object.hasOwn(afterSymbols, symbol)) {
      addChange('major', symbolPath, 'removed', packageName);
      removals.push({ path: symbolPath.join('.'), packageName, entry: beforeSymbols[symbol] });
    } else if (!Object.hasOwn(beforeSymbols, symbol)) {
      addChange('major', symbolPath, 'added-root-symbol', packageName);
      newRootSymbols.push(symbolPath.join('.'));
    } else {
      compareEntry(
        assertRecord(beforeSymbols[symbol], `${symbolPath.join('.')} baseline`),
        assertRecord(afterSymbols[symbol], `${symbolPath.join('.')} candidate`),
        symbolPath,
        addChange,
        packageName,
      );
    }
  }
}

function elementsModuleRelease(subpath, symbol, before, after) {
  if (
    hasCompatibleInterfaceAddition(before, after) ||
    hasCompatibleElementsNamespaceAddition(symbol, before, after) ||
    (subpath === '.' &&
      (hasCompatibleClassAddition(before, after) ||
        hasCompatibleElementsClassAddition(before, after)))
  )
    return 'minor';
  return 'major';
}

function compareInterfaceMembers(before, after, symbolPath, packageName, addChange) {
  const { signature: oldSignature = '', ...oldMetadata } = before ?? {};
  const { signature: newSignature = '', ...newMetadata } = after ?? {};
  if (
    (before && after && !isDeepStrictEqual(oldMetadata.kinds, newMetadata.kinds)) ||
    ![oldSignature, newSignature].some((source) => /\binterface\s/u.test(source))
  )
    return false;
  const previous = projectInterfaceMembers(oldSignature);
  const next = projectInterfaceMembers(newSignature);
  if (!previous.interfaces.size && !next.interfaces.size) return false;

  function compare(path, oldValue, newValue, additive = true) {
    if (isDeepStrictEqual(oldValue, newValue)) return;
    const kind =
      oldValue === undefined ? 'added' : newValue === undefined ? 'removed' : 'signature';
    const release = kind === 'added' && additive ? 'minor' : 'major';
    addChange(release, path, kind, packageName, { values: [oldValue, newValue] });
  }

  compare(
    symbolPath,
    before && { ...oldMetadata, signature: previous.rest },
    after && { ...newMetadata, signature: next.rest },
  );
  for (const key of new Set([...previous.interfaces.keys(), ...next.interfaces.keys()])) {
    const old = previous.interfaces.get(key);
    const current = next.interfaces.get(key);
    const interfacePath = [...symbolPath, 'interfaces', ...(old ?? current).path];
    compare(interfacePath, old?.headers, current?.headers);
    for (const name of new Set([
      ...(old?.properties.keys() ?? []),
      ...(current?.properties.keys() ?? []),
    ])) {
      const prior = old?.properties.get(name);
      const property = current?.properties.get(name);
      compare(
        [...interfacePath, 'properties', name],
        prior?.signatures,
        property?.signatures,
        !old || property?.optional,
      );
    }
  }
  return true;
}

function compareModules(before, after, path, packageName, addChange, removals, historical) {
  const beforeModules = assertRecord(before ?? {}, `${path.join('.')} baseline`);
  const afterModules = assertRecord(after ?? {}, `${path.join('.')} candidate`);
  for (const subpath of new Set([...Object.keys(beforeModules), ...Object.keys(afterModules)])) {
    const modulePath = [...path, subpath];
    if (!Object.hasOwn(afterModules, subpath)) {
      addChange('major', modulePath, 'removed', packageName);
      removals.push({ path: modulePath.join('.'), packageName, entry: beforeModules[subpath] });
      continue;
    }
    if (!Object.hasOwn(beforeModules, subpath)) {
      addChange('minor', modulePath, 'added', packageName);
      continue;
    }
    const beforeModule = assertRecord(beforeModules[subpath], `${modulePath.join('.')} baseline`);
    const afterModule = assertRecord(afterModules[subpath], `${modulePath.join('.')} candidate`);
    for (const key of ['target', 'declaration', 'elementBaseTypes']) {
      if (!isDeepStrictEqual(beforeModule[key], afterModule[key])) {
        const addsStylesheetTypes =
          key === 'declaration' &&
          beforeModule.target.endsWith('.css') &&
          beforeModule.target === afterModule.target &&
          beforeModule.declaration === null &&
          typeof afterModule.declaration === 'string';
        addChange(addsStylesheetTypes ? 'minor' : 'major', [...modulePath, key], key, packageName);
      }
    }
    const beforeSymbols = assertRecord(
      beforeModule.symbols ?? {},
      `${modulePath}.symbols baseline`,
    );
    const afterSymbols = assertRecord(afterModule.symbols ?? {}, `${modulePath}.symbols candidate`);
    for (const symbol of new Set([...Object.keys(beforeSymbols), ...Object.keys(afterSymbols)])) {
      const symbolPath = [...modulePath, 'symbols', symbol];
      const previous = beforeSymbols[symbol];
      const candidate = afterSymbols[symbol];
      if (!Object.hasOwn(afterSymbols, symbol)) {
        if (!compareInterfaceMembers(previous, undefined, symbolPath, packageName, addChange))
          addChange('major', symbolPath, 'removed', packageName);
        removals.push({ path: symbolPath.join('.'), packageName, entry: beforeSymbols[symbol] });
      } else if (!Object.hasOwn(beforeSymbols, symbol)) {
        if (!compareInterfaceMembers(undefined, candidate, symbolPath, packageName, addChange))
          addChange('minor', symbolPath, 'added', packageName);
      } else if (!isDeepStrictEqual(previous, candidate)) {
        if (compareInterfaceMembers(previous, candidate, symbolPath, packageName, addChange))
          continue;
        const release =
          packageName === ELEMENTS_PACKAGE
            ? elementsModuleRelease(subpath, symbol, previous, candidate)
            : 'major';
        const bindingRelease = historical
          ? hasCompatibleInterfaceAddition(previous, candidate)
            ? 'minor'
            : 'major'
          : undefined;
        addChange(release, symbolPath, 'signature', packageName, { bindingRelease });
      }
    }
    changedUnknownKeys(
      beforeModule,
      afterModule,
      new Set(['target', 'declaration', 'symbols', 'elementBaseTypes']),
      modulePath,
      addChange,
      packageName,
    );
  }
}

/**
 * Spec 166's tag sheets: a page that imports a tag's sheet relies on every
 * token it declares, so a sheet or a token that disappears is major and one
 * that appears is minor.
 */
function compareTagSheets(before, after, path, packageName, addChange) {
  const beforeSheets = assertRecord(before.sheets ?? {}, `${path.join('.')}.sheets baseline`);
  const afterSheets = assertRecord(after.sheets ?? {}, `${path.join('.')}.sheets candidate`);
  for (const tag of new Set([...Object.keys(beforeSheets), ...Object.keys(afterSheets)])) {
    const sheetPath = [...path, 'sheets', tag];
    if (!Object.hasOwn(afterSheets, tag)) {
      addChange('major', sheetPath, 'removed', packageName);
      continue;
    }
    if (!Object.hasOwn(beforeSheets, tag)) {
      addChange('minor', sheetPath, 'added', packageName);
      continue;
    }
    const beforeTokens = new Set(beforeSheets[tag].tokens);
    const afterTokens = new Set(afterSheets[tag].tokens);
    for (const token of beforeTokens) {
      if (!afterTokens.has(token))
        addChange('major', [...sheetPath, token], 'removed', packageName);
    }
    for (const token of afterTokens) {
      if (!beforeTokens.has(token)) addChange('minor', [...sheetPath, token], 'added', packageName);
    }
  }
  changedUnknownKeys(before, after, new Set(['target', 'sheets']), path, addChange, packageName);
}

function compareStylesheets(before, after, path, packageName, addChange) {
  const beforeStylesheets = assertRecord(before ?? {}, `${path.join('.')} baseline`);
  const afterStylesheets = assertRecord(after ?? {}, `${path.join('.')} candidate`);
  for (const subpath of new Set([
    ...Object.keys(beforeStylesheets),
    ...Object.keys(afterStylesheets),
  ])) {
    const stylesheetPath = [...path, subpath];
    if (!Object.hasOwn(afterStylesheets, subpath)) {
      addChange('major', stylesheetPath, 'removed', packageName);
      continue;
    }
    if (!Object.hasOwn(beforeStylesheets, subpath)) {
      addChange('minor', stylesheetPath, 'added', packageName);
      continue;
    }
    const beforeStylesheet = assertRecord(
      beforeStylesheets[subpath],
      `${stylesheetPath.join('.')} baseline`,
    );
    const afterStylesheet = assertRecord(
      afterStylesheets[subpath],
      `${stylesheetPath.join('.')} candidate`,
    );
    if (beforeStylesheet.target !== afterStylesheet.target) {
      addChange('major', [...stylesheetPath, 'target'], 'target', packageName);
    }
    if (beforeStylesheet.pageContract === true || afterStylesheet.pageContract === true) {
      // The base sheet records a marker and has no token contexts to compare.
      changedUnknownKeys(
        beforeStylesheet,
        afterStylesheet,
        new Set(['target']),
        stylesheetPath,
        addChange,
        packageName,
      );
      continue;
    }
    if (beforeStylesheet.anchorButton === true || afterStylesheet.anchorButton === true) {
      compareAnchorButtonStylesheets(
        beforeStylesheet,
        afterStylesheet,
        stylesheetPath,
        packageName,
        addChange,
      );
      continue;
    }
    if (beforeStylesheet.sheets !== undefined || afterStylesheet.sheets !== undefined) {
      compareTagSheets(beforeStylesheet, afterStylesheet, stylesheetPath, packageName, addChange);
      continue;
    }
    const beforeContexts = assertRecord(
      beforeStylesheet.contexts,
      `${stylesheetPath}.contexts baseline`,
    );
    const afterContexts = assertRecord(
      afterStylesheet.contexts,
      `${stylesheetPath}.contexts candidate`,
    );
    for (const context of new Set([
      ...Object.keys(beforeContexts),
      ...Object.keys(afterContexts),
    ])) {
      const contextPath = [...stylesheetPath, 'contexts', context];
      if (!Object.hasOwn(afterContexts, context)) {
        addChange('major', contextPath, 'removed', packageName);
        continue;
      }
      if (!Object.hasOwn(beforeContexts, context)) {
        addChange('minor', contextPath, 'added', packageName);
        continue;
      }
      const beforeTokens = assertRecord(
        beforeContexts[context],
        `${contextPath.join('.')} baseline`,
      );
      const afterTokens = assertRecord(
        afterContexts[context],
        `${contextPath.join('.')} candidate`,
      );
      for (const token of new Set([...Object.keys(beforeTokens), ...Object.keys(afterTokens)])) {
        const tokenPath = [...contextPath, token];
        if (!Object.hasOwn(afterTokens, token)) {
          addChange('major', tokenPath, 'removed', packageName);
        } else if (!Object.hasOwn(beforeTokens, token)) {
          addChange('minor', tokenPath, 'added', packageName);
        } else if (beforeTokens[token] !== afterTokens[token]) {
          addChange('major', tokenPath, 'effective-value', packageName);
        }
      }
    }
    changedUnknownKeys(
      beforeStylesheet,
      afterStylesheet,
      new Set(['target', 'contexts']),
      stylesheetPath,
      addChange,
      packageName,
    );
  }
}

function compareAnchorButtonStylesheets(before, after, path, packageName, addChange) {
  if (before.anchorButton !== after.anchorButton) {
    addChange('major', [...path, 'anchorButton'], 'signature', packageName);
    return;
  }
  const beforeValues = before.attributeValues ?? {};
  const afterValues = after.attributeValues ?? {};
  for (const name of new Set([...Object.keys(beforeValues), ...Object.keys(afterValues)])) {
    const previous = new Set(beforeValues[name]);
    const next = new Set(afterValues[name]);
    const attributePath = [...path, 'attributeValues', name];
    for (const value of previous) {
      if (!next.has(value)) addChange('major', [...attributePath, value], 'removed', packageName);
    }
    for (const value of next) {
      if (!previous.has(value)) addChange('minor', [...attributePath, value], 'added', packageName);
    }
  }
  changedUnknownKeys(
    before,
    after,
    new Set(['target', 'anchorButton', 'attributeValues']),
    path,
    addChange,
    packageName,
  );
}

function comparePackage(packageName, before, after, addChange, removals, newRootSymbols) {
  const path = ['packages', packageName];
  compareEntryMap(
    before.exports,
    after.exports,
    [...path, 'exports'],
    packageName,
    addChange,
    removals,
  );
  compareComponents(
    before.components,
    after.components,
    [...path, 'components'],
    packageName,
    addChange,
    removals,
  );
  compareModules(
    before.modules,
    after.modules,
    [...path, 'modules'],
    packageName,
    addChange,
    removals,
    before.version === '0.0.0',
  );
  compareEntryMap(
    before.tokens,
    after.tokens,
    [...path, 'tokens'],
    packageName,
    addChange,
    removals,
    {
      ignoreTypeDefault: before.stylesheets !== undefined && after.stylesheets !== undefined,
    },
  );
  compareStylesheets(
    before.stylesheets,
    after.stylesheets,
    [...path, 'stylesheets'],
    packageName,
    addChange,
  );
  compareRootSymbols(
    before.rootSymbols,
    after.rootSymbols,
    [...path, 'rootSymbols'],
    packageName,
    addChange,
    removals,
    newRootSymbols,
  );
  changedUnknownKeys(before, after, PACKAGE_KEYS, path, addChange, packageName);
}

function jsonPointer(path) {
  return `/${path.map((segment) => segment.replaceAll('~', '~0').replaceAll('/', '~1')).join('/')}`;
}

function surfaceValue(surface, [scope, ...segments]) {
  if (scope === 'browserBaseline')
    return surface.browserBaseline.includes(segments[0]) || undefined;
  let value = scope === 'surface' ? surface : surface[scope];
  for (const key of segments) {
    if (value === undefined || value === null) return undefined;
    value = Object.getOwnPropertyDescriptor(value, key)?.value;
  }
  return value;
}

function addedCollections(path) {
  const [scope, , facet, , group] = path;
  if (scope !== 'packages') return null;
  if (path.length === 2) return PACKAGE_KEYS;
  if (path.length === 4) {
    if (facet === 'components') return COMPONENT_FACETS;
    if (facet === 'modules') return new Set(['symbols']);
    if (facet === 'stylesheets') return new Set(['contexts', 'sheets']);
  }
  if (path.length === 6 && facet === 'stylesheets' && group === 'contexts') return new Set();
  return null;
}

function deltaDigest(classification, before, after, container = false) {
  return canonicalJsonSha256({
    ...classification,
    before: before === undefined ? [] : [before],
    after: after === undefined ? [] : [after],
    container,
  });
}

function memberSignature(value, present) {
  // Set members have a path but no stored value of their own.
  const member = value === undefined && present ? true : value;
  return canonicalJsonSha256(member === undefined ? [] : [member]);
}

function bindDelta(
  deltas,
  path,
  beforeSurface,
  afterSurface,
  classification,
  { bindingRelease = classification.release, values } = {},
) {
  const save = (segments, before, after, container = false) => {
    const pointer = jsonPointer(segments);
    if (deltas.has(pointer)) {
      throw new Error(`Duplicate public API delta at ${pointer}`);
    }
    const sha256 = deltaDigest(
      { ...classification, release: bindingRelease },
      before,
      after,
      container,
    );
    deltas.set(pointer, {
      ...classification,
      sha256,
      before: memberSignature(before, classification.kind === 'removed'),
      after: memberSignature(after, classification.kind === 'added'),
    });
  };

  if (values) {
    save(path, ...values);
    return;
  }

  // A newly added collection has its own presence marker and per-member
  // bindings. Adding a sibling must leave already declared members valid.
  const bindAddition = (segments, value) => {
    if (
      segments.length === 6 &&
      segments[2] === 'modules' &&
      segments[4] === 'symbols' &&
      compareInterfaceMembers(
        undefined,
        value,
        segments,
        classification.packageName,
        (_release, memberPath, _kind, _owner, { values: memberValues }) =>
          save(memberPath, ...memberValues),
      )
    )
      return;
    const collections = addedCollections(segments);
    if (!collections || value === null || typeof value !== 'object' || Array.isArray(value)) {
      save(segments, undefined, value);
      return;
    }
    save(segments, undefined, true, true);
    for (const [key, child] of Object.entries(value)) {
      if (segments.length === 2 && key === 'version') continue;
      if (
        !collections.has(key) ||
        child === null ||
        typeof child !== 'object' ||
        Array.isArray(child)
      ) {
        save([...segments, key], undefined, child);
        continue;
      }
      for (const [name, entry] of Object.entries(child)) {
        bindAddition([...segments, key, name], entry);
      }
    }
  };

  let after = surfaceValue(afterSurface, path);
  if (classification.kind === 'added') {
    const [scope, name, facet] = path;
    if (
      scope === 'packages' &&
      facet === 'tokens' &&
      beforeSurface.packages[name]?.stylesheets &&
      afterSurface.packages[name]?.stylesheets
    ) {
      after = { ...after };
      delete after.type;
      delete after.default;
    }
    bindAddition(path, after);
  } else {
    save(path, surfaceValue(beforeSurface, path), after);
  }
}

function classifySnapshots(baseline, candidate, { bind = false } = {}) {
  const changes = [];
  const removals = [];
  const deltas = new Map();
  const newRootSymbols = [];
  let release = 'patch';
  const addChange = (changeRelease, path, kind, packageName = null, options = {}) => {
    if (RELEASE_RANK[changeRelease] > RELEASE_RANK[release]) release = changeRelease;
    changes.push({ release: changeRelease, path: path.join('.'), kind, packageName });
    if (bind) {
      bindDelta(
        deltas,
        path,
        baseline.surface,
        candidate.surface,
        {
          release: changeRelease,
          kind,
          packageName,
        },
        options,
      );
    }
  };

  const beforeSurface = baseline.surface;
  const afterSurface = candidate.surface;
  const beforeBrowsers = new Set(beforeSurface.browserBaseline);
  const afterBrowsers = new Set(afterSurface.browserBaseline);
  for (const browser of beforeBrowsers) {
    if (!afterBrowsers.has(browser)) {
      addChange('major', ['browserBaseline', browser], 'removed', ELEMENTS_PACKAGE);
    }
  }
  for (const browser of afterBrowsers) {
    if (!beforeBrowsers.has(browser)) {
      addChange('minor', ['browserBaseline', browser], 'added', ELEMENTS_PACKAGE);
    }
  }

  const beforePackages = beforeSurface.packages;
  const afterPackages = afterSurface.packages;
  for (const packageName of new Set([
    ...Object.keys(beforePackages),
    ...Object.keys(afterPackages),
  ])) {
    if (!Object.hasOwn(afterPackages, packageName)) {
      addChange('major', ['packages', packageName], 'removed', packageName);
      removals.push({
        path: `packages.${packageName}`,
        packageName,
        entry: beforePackages[packageName],
      });
    } else if (!Object.hasOwn(beforePackages, packageName)) {
      addChange('minor', ['packages', packageName], 'added', packageName);
    } else {
      comparePackage(
        packageName,
        beforePackages[packageName],
        afterPackages[packageName],
        addChange,
        removals,
        newRootSymbols,
      );
    }
  }
  changedUnknownKeys(
    beforeSurface,
    afterSurface,
    new Set(['packages', 'browserBaseline']),
    ['surface'],
    addChange,
  );
  return { release, changes, removals, newRootSymbols, ...(bind ? { deltas } : {}) };
}

function validatePackages(packages, label) {
  if (!Array.isArray(packages) || packages.length === 0) {
    throw new TypeError(`${label} packages must be a non-empty array`);
  }
  const unique = new Set();
  for (const packageName of packages) {
    if (typeof packageName !== 'string' || packageName.trim() === '' || unique.has(packageName)) {
      throw new TypeError(`${label} packages must contain unique non-empty package names`);
    }
    unique.add(packageName);
  }
  return [...unique].sort((left, right) => left.localeCompare(right));
}

function validateDeclarationCommon(declaration, schemaVersion = SNAPSHOT_SCHEMA_VERSION) {
  const record = assertRecord(declaration, 'API change declaration');
  if (record.schemaVersion !== schemaVersion) {
    throw new TypeError(`API change declaration schemaVersion must be ${schemaVersion}`);
  }
  const packages = validatePackages(record.packages, 'API change declaration');
  if (!Object.hasOwn(RELEASE_RANK, record.release)) {
    throw new TypeError('API change declaration release must be patch, minor, or major');
  }
  if (typeof record.reason !== 'string' || record.reason.trim() === '') {
    throw new TypeError('API change declaration reason must be non-empty');
  }
  return { record, packages };
}

function changedPackages(classification) {
  const affected = new Set();
  for (const change of classification.changes) {
    if (typeof change.packageName === 'string') affected.add(change.packageName);
  }
  return [...affected].sort((left, right) => left.localeCompare(right));
}

function validateBoundDeclaration(declaration, baseline, candidate, classification) {
  const { record, packages } = validateDeclarationCommon(declaration);
  if (record.firstRelease === true) {
    throw new TypeError('first-release declaration cannot be used with a baseline');
  }
  if (record.baselineSha256 !== baseline.surfaceSha256) {
    throw new Error('API change declaration baseline digest is stale');
  }
  if (record.candidateSha256 !== candidate.surfaceSha256) {
    throw new Error('API change declaration candidate digest is stale');
  }
  for (const packageName of packages) {
    const baselinePackage = baseline.surface.packages[packageName];
    const candidatePackage = candidate.surface.packages[packageName];
    if (!baselinePackage || !candidatePackage) {
      throw new Error(`API change declaration package ${packageName} is absent from a snapshot`);
    }
    if (record.baselineVersion !== baselinePackage.version) {
      throw new Error(`API change declaration baseline version is stale for ${packageName}`);
    }
  }
  const affectedPackages = changedPackages(classification);
  if (!isDeepStrictEqual(packages, affectedPackages)) {
    throw new Error(
      `API change declaration packages must exactly match changed packages: ${affectedPackages.join(', ')}`,
    );
  }
  return record;
}

function validateFirstReleaseDeclaration(declaration, candidate) {
  if (!declaration) {
    throw new Error('A missing baseline requires an explicit first-release declaration');
  }
  const { record, packages } = validateDeclarationCommon(declaration);
  if (record.firstRelease !== true) {
    throw new Error('A missing baseline requires firstRelease: true');
  }
  if (record.baselineVersion !== null || record.baselineSha256 !== null) {
    throw new Error('A first-release declaration must have a null baseline version and digest');
  }
  if (record.candidateSha256 !== candidate.surfaceSha256) {
    throw new Error('First-release declaration candidate digest is stale');
  }
  const candidatePackages = Object.keys(candidate.surface.packages).sort((left, right) =>
    left.localeCompare(right),
  );
  if (!isDeepStrictEqual(packages, candidatePackages)) {
    throw new Error('First-release declaration must name every candidate package exactly');
  }
  if (record.release !== 'minor') {
    throw new Error('First-release declaration must classify the initial surface as minor');
  }
  return record;
}

function declarationPackage(pointer) {
  const [root, scope, name, ...children] = pointer.split('/');
  if (root !== '' || !name || /~(?![01])/u.test(pointer)) return undefined;
  if (scope === 'packages') return name.replaceAll('~1', '/').replaceAll('~0', '~');
  if (scope === 'browserBaseline' && children.length === 0) return ELEMENTS_PACKAGE;
  return undefined;
}

function validateAdditiveDeclaration(declaration, baseline) {
  const fingerprint = declaration?.schemaVersion === FINGERPRINT_DECLARATION_VERSION;
  const version = fingerprint ? FINGERPRINT_DECLARATION_VERSION : DECLARATION_SCHEMA_VERSION;
  const { record, packages } = validateDeclarationCommon(declaration, version);
  const fields = new Set([
    'baselineSha256',
    'baselineVersions',
    'deltas',
    'packages',
    'reason',
    'release',
    'schemaVersion',
  ]);
  if (Object.keys(record).some((key) => !fields.has(key))) {
    throw new TypeError('API change declaration contains an unknown field');
  }
  if (record.baselineSha256 !== baseline.surfaceSha256) {
    throw new Error('API change declaration baseline digest is stale');
  }
  const baselineVersions = Object.fromEntries(
    packages.map((name) => [name, baseline.surface.packages[name]?.version ?? null]),
  );
  if (!isDeepStrictEqual(record.baselineVersions, baselineVersions)) {
    throw new Error('API change declaration baseline versions are stale');
  }
  const entries = Object.entries(assertRecord(record.deltas, 'API change declaration deltas'));
  const affectedPackages = new Set();
  for (const [pointer, entry] of entries) {
    const owner = declarationPackage(pointer);
    if (!owner) throw new Error(`API change declaration delta is unowned at ${pointer}`);
    affectedPackages.add(owner);
    if (fingerprint) {
      if (typeof entry !== 'string' || !SHA256_PATTERN.test(entry)) {
        throw new TypeError(`API change declaration delta digest is invalid at ${pointer}`);
      }
      continue;
    }
    const transition = assertRecord(entry, `API declaration signatures at ${pointer}`);
    if (
      Object.keys(transition).length !== 2 ||
      typeof transition.before !== 'string' ||
      typeof transition.after !== 'string' ||
      !SHA256_PATTERN.test(transition.before) ||
      !SHA256_PATTERN.test(transition.after) ||
      transition.before === transition.after
    ) {
      throw new TypeError(`API change declaration signatures are invalid at ${pointer}`);
    }
  }
  if (
    !isDeepStrictEqual(
      packages,
      [...affectedPackages].sort((a, b) => a.localeCompare(b)),
    )
  ) {
    throw new Error('API change declaration packages must exactly match its deltas');
  }
  return { entries, fingerprint, release: record.release };
}

function highestRelease(left, right) {
  return RELEASE_RANK[right] > RELEASE_RANK[left] ? right : left;
}

/** Preserve the archive for bootstrap declarations that predate verified releases. */
export function withoutPublishedBootstrapDeclarations(declarations, publishedDeclarations = []) {
  const history = new Set(
    publishedDeclarations
      .filter((record) =>
        Object.values(record.baselineVersions ?? {}).every(
          (version) => version === null || version === '0.0.0',
        ),
      )
      .map(canonicalJsonSha256),
  );
  return declarations.filter((record) => !history.has(canonicalJsonSha256(record)));
}

function publishedReferences(baseline, previousPublications) {
  const snapshots = [baseline];
  const positions = new Map([[baseline.surfaceSha256, 0]]);
  const changes = new Map();
  const earlier = previousPublications[Symbol.iterator]();
  return (digest) => {
    while (!positions.has(digest)) {
      const { value, done } = earlier.next();
      if (done) throw new Error('API change declaration baseline digest is stale');
      const previous = validateSnapshot(value, 'previous published baseline');
      positions.set(previous.surfaceSha256, snapshots.length);
      snapshots.push(previous);
    }
    const position = positions.get(digest);
    return {
      baseline: snapshots[position],
      *publishedChanges(pointer) {
        for (let index = position; index > 0; index--) {
          if (!changes.has(index)) {
            const { deltas } = classifySnapshots(snapshots[index], snapshots[index - 1], {
              bind: true,
            });
            changes.set(index, deltas);
          }
          const change = changes.get(index).get(pointer);
          if (change) yield change;
        }
      },
    };
  };
}

function reachableTransitions(before, transitions) {
  const signatures = new Set([before]);
  for (const signature of signatures) {
    for (const transition of transitions) {
      if (transition.before === signature) signatures.add(transition.after);
    }
  }
  return transitions.filter((transition) => signatures.has(transition.before));
}

function expandInterfaceDeclaration(pointer, entry, fingerprint, baseline, candidate) {
  const match = /^\/packages\/([^/]+)\/modules\/([^/]+)\/symbols\/([^/]+)$/u.exec(pointer);
  if (!match) return undefined;
  const [packageName, subpath, symbol] = match
    .slice(1)
    .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'));
  const path = ['packages', packageName, 'modules', subpath, 'symbols', symbol];
  const previous = surfaceValue(baseline.surface, path);
  const next = surfaceValue(candidate.surface, path);
  if (
    isDeepStrictEqual(previous, next) ||
    ![previous, next].some((value) => /\binterface\s/u.test(value?.signature ?? ''))
  )
    return undefined;

  // The old record contains hashes. Recover both signed values from the
  // original baseline and the candidate before projecting either of them.
  if (fingerprint) {
    const kind = previous === undefined ? 'added' : next === undefined ? 'removed' : 'signature';
    const historical = baseline.surface.packages[packageName]?.version === '0.0.0';
    let release = kind === 'added' ? 'minor' : 'major';
    if (kind === 'signature') {
      if (historical && hasCompatibleInterfaceAddition(previous, next)) release = 'minor';
      else if (!historical && packageName === ELEMENTS_PACKAGE)
        release = elementsModuleRelease(subpath, symbol, previous, next);
    }
    if (deltaDigest({ release, kind, packageName }, previous, next) !== entry) return undefined;
  } else if (
    entry.before !== memberSignature(previous, false) ||
    entry.after !== memberSignature(next, false)
  )
    return undefined;

  const bindings = [];
  const expanded = compareInterfaceMembers(
    previous,
    next,
    path,
    packageName,
    (_release, memberPath, _kind, _owner, { values: [before, after] }) => {
      bindings.push([
        jsonPointer(memberPath),
        {
          before: memberSignature(before, false),
          after: memberSignature(after, false),
        },
        false,
      ]);
    },
  );
  return expanded ? bindings : undefined;
}

function declarationBindings(entries, fingerprint, baseline, candidate) {
  return entries.flatMap(
    ([pointer, entry]) =>
      expandInterfaceDeclaration(pointer, entry, fingerprint, baseline, candidate) ?? [
        [pointer, entry, fingerprint],
      ],
  );
}

function verifiedLegacyDeltas(declaration, baseline, candidate, classification) {
  if (declaration.schemaVersion === SNAPSHOT_SCHEMA_VERSION) {
    validateBoundDeclaration(declaration, baseline, candidate, classification);
    if (RELEASE_RANK[declaration.release] < RELEASE_RANK[classification.release]) {
      throw new Error('Legacy API change declaration release is lower than its actual release');
    }
    return classification.deltas;
  }

  const { entries, fingerprint, release } = validateAdditiveDeclaration(declaration, baseline);
  const verified = new Map();
  for (const [pointer, entry, isFingerprint] of declarationBindings(
    entries,
    fingerprint,
    baseline,
    candidate,
  )) {
    const delta = classification.deltas.get(pointer);
    if (
      !delta ||
      (isFingerprint
        ? entry !== delta.sha256
        : entry.before !== delta.before || entry.after !== delta.after)
    ) {
      throw new Error(`Legacy declaration does not match the sealed candidate at ${pointer}`);
    }
    if (RELEASE_RANK[release] < RELEASE_RANK[delta.release]) {
      throw new Error(`Legacy API change declaration release is too low at ${pointer}`);
    }
    verified.set(pointer, delta);
  }
  return verified;
}

function declarationCoverage(
  declarations,
  baseline,
  candidate,
  deltas,
  { previousPublications = [], publishedDeclarations },
) {
  const coverage = new Map();
  const stale = new Set();
  const tips = new Map();
  const members = new Map();
  const reference = publishedReferences(baseline, previousPublications);
  for (const declaration of withoutPublishedBootstrapDeclarations(
    declarations,
    publishedDeclarations,
  )) {
    const published = reference(declaration.baselineSha256);
    const { entries, fingerprint, release } = validateAdditiveDeclaration(
      declaration,
      published.baseline,
    );
    const bindings = declarationBindings(entries, fingerprint, published.baseline, candidate);
    for (const [pointer, entry, isFingerprint] of bindings) {
      const delta = deltas.get(pointer);
      // A member whose signature already matches publication needs no declaration.
      if (!delta) continue;
      if (!members.has(pointer))
        members.set(pointer, { pending: 0, shipped: false, transitions: [] });
      const member = members.get(pointer);
      const history = [...published.publishedChanges(pointer)];
      const shipped = history.some((change) =>
        isFingerprint ? change.sha256 === entry : change.after === entry.after,
      );
      // Retire transitions that shipped and superseded branches from the
      // old baseline. A successor can still start at the published tip.
      if (shipped || (history[0] && (isFingerprint || entry.before === history[0].before))) {
        member.shipped ||= shipped;
        continue;
      }
      member.pending++;
      const transition = isFingerprint ? (delta.sha256 === entry ? delta : undefined) : entry;
      if (transition) member.transitions.push({ ...transition, release });
    }
  }
  for (const [pointer, { pending, shipped, transitions }] of members) {
    const { before, after } = deltas.get(pointer);
    const reachable = reachableTransitions(before, transitions);
    for (const transition of reachable) {
      if (transition.after === after) {
        coverage.set(pointer, highestRelease(coverage.get(pointer) ?? 'patch', transition.release));
      }
    }
    if (!coverage.has(pointer) && (pending > 0 || !shipped)) stale.add(pointer);
    const sources = new Set(reachable.map((transition) => transition.before));
    const endpoints = new Set(reachable.map((transition) => transition.after));
    for (const source of sources) endpoints.delete(source);
    if (endpoints.size === 1) tips.set(pointer, endpoints.values().next().value);
  }
  return { coverage, stale, tips };
}

function deprecationIsAtLeastOneMinorOld(deprecatedSince, baselineVersion) {
  const deprecated = parseSemver(deprecatedSince, 'removed API deprecatedSince');
  const baseline = parseSemver(baselineVersion, 'removed API baseline version');
  return (
    baseline.major > deprecated.major ||
    (baseline.major === deprecated.major && baseline.minor > deprecated.minor)
  );
}

function removalReason(removal, baseline, publishedTokens) {
  // The bootstrap snapshot predates later token deprecations. Use the
  // frozen published evidence for the same token when it exists.
  const prefix = 'packages.@kimen/tokens.tokens.';
  const comparisonVersion = baseline.surface.packages[removal.packageName]?.version;
  const published =
    comparisonVersion === '0.0.0' && removal.path.startsWith(prefix)
      ? publishedTokens?.tokens[removal.path.slice(prefix.length)]
      : undefined;
  const entry = published ?? removal.entry;
  if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
    return `${removal.path} was removed without deprecation and replacement metadata`;
  }
  if (typeof entry.deprecatedSince !== 'string' || entry.deprecatedSince.trim() === '') {
    return `${removal.path} was removed without prior deprecation metadata`;
  }
  if (typeof entry.replacement !== 'string' || entry.replacement.trim() === '') {
    return `${removal.path} was removed without replacement metadata`;
  }
  const baselineVersion = published ? publishedTokens.version : comparisonVersion;
  if (
    !baselineVersion ||
    !deprecationIsAtLeastOneMinorOld(entry.deprecatedSince, baselineVersion)
  ) {
    return `${removal.path} deprecation must ship for at least one prior minor before removal`;
  }
  return null;
}

/** Create the v1 canonical, digest-bearing public API envelope. */
export function createPublicApiSnapshot(surface) {
  const normalizedSurface = normalizeSurface(surface);
  return {
    schemaVersion: SNAPSHOT_SCHEMA_VERSION,
    surface: normalizedSurface,
    surfaceSha256: canonicalJsonSha256(normalizedSurface),
  };
}

/** Classify a digest-valid candidate relative to a digest-valid baseline. */
export function classifyPublicApiChange({ baseline, candidate }) {
  const validBaseline = validateSnapshot(baseline, 'baseline');
  const validCandidate = validateSnapshot(candidate, 'candidate');
  return classifySnapshots(validBaseline, validCandidate);
}

/** Draft a declaration for the candidate deltas not already covered by the ledger. */
export function createPublicApiDeclaration({
  baseline,
  candidate,
  declarations = [],
  release,
  reason,
  legacy,
  publishedDeclarations,
  previousPublications,
}) {
  const validBaseline = validateSnapshot(baseline, 'baseline');
  const validCandidate = validateSnapshot(candidate, 'candidate');
  const classification = classifySnapshots(validBaseline, validCandidate, {
    bind: true,
  });
  const { deltas } = classification;
  const { coverage, tips } = declarationCoverage(
    declarations,
    validBaseline,
    validCandidate,
    deltas,
    {
      publishedDeclarations,
      previousPublications,
    },
  );
  const uncovered = [...deltas].filter(([path]) => !coverage.has(path));
  if (uncovered.length === 0) throw new Error('No undeclared public API deltas');

  if (legacy) {
    const { candidate: oldCandidate, declaration } = legacy;
    const original = legacy.baseline
      ? validateSnapshot(legacy.baseline, 'legacy baseline')
      : publishedReferences(validBaseline, previousPublications ?? [])(declaration.baselineSha256)
          .baseline;
    const old =
      oldCandidate === candidate
        ? validCandidate
        : validateSnapshot(oldCandidate, 'legacy candidate');
    const previous =
      old === validCandidate && original.surfaceSha256 === validBaseline.surfaceSha256
        ? classification
        : classifySnapshots(original, old, { bind: true });
    const declared = verifiedLegacyDeltas(declaration, original, old, previous);
    const different = uncovered.find(([path, { before, after }]) => {
      const sealed = declared.get(path);
      return sealed?.before !== before || sealed?.after !== after;
    });
    if (different) {
      throw new Error(`Legacy declaration does not match the uncovered delta at ${different[0]}`);
    }
    ({ release, reason } = declaration);
  }

  const packages = [...new Set(uncovered.map(([, delta]) => delta.packageName))].sort((a, b) =>
    a.localeCompare(b),
  );
  const result = {
    baselineSha256: validBaseline.surfaceSha256,
    baselineVersions: Object.fromEntries(
      packages.map((name) => [name, validBaseline.surface.packages[name]?.version ?? null]),
    ),
    deltas: Object.fromEntries(
      uncovered.map(([path, { before, after }]) => [
        path,
        { before: legacy ? before : (tips.get(path) ?? before), after },
      ]),
    ),
    packages,
    reason,
    release,
    schemaVersion: DECLARATION_SCHEMA_VERSION,
  };
  validateAdditiveDeclaration(result, validBaseline);
  return result;
}

/** Rehydrate a grandfathered declaration from the exact previously accepted snapshot. */
export function createAcceptedPublicApiDeclaration({ baseline, candidate, declaration }) {
  return createPublicApiDeclaration({ baseline, candidate, legacy: { candidate, declaration } });
}

/** Decide whether every public API delta has a matching declaration and release class. */
export function evaluatePublicApiChange({
  baseline,
  candidate,
  declaration,
  declarations,
  publishedTokens,
  publishedDeclarations,
  previousPublications,
}) {
  if (declaration !== undefined && declarations !== undefined) {
    throw new TypeError('Pass either a fixture declaration or active declarations');
  }
  const validCandidate = validateSnapshot(candidate, 'candidate');
  if (baseline === null) {
    const firstRelease = declarations ?? (declaration ? [declaration] : []);
    if (firstRelease.length > 1)
      throw new Error('A first release requires exactly one declaration');
    validateFirstReleaseDeclaration(firstRelease[0], validCandidate);
    return { release: 'minor', decision: 'passed', reasons: [], changes: [] };
  }

  const validBaseline = validateSnapshot(baseline, 'baseline');
  const { deltas, ...classification } = classifySnapshots(validBaseline, validCandidate, {
    bind: declarations !== undefined,
  });
  const validDeclaration = declaration
    ? validateBoundDeclaration(declaration, validBaseline, validCandidate, classification)
    : null;
  const reasons = [];
  let release = classification.release;
  if (declarations !== undefined) {
    const { coverage, stale } = declarationCoverage(
      declarations,
      validBaseline,
      validCandidate,
      deltas,
      {
        publishedDeclarations,
        previousPublications,
      },
    );
    for (const [pointer, delta] of deltas) {
      const declared = coverage.get(pointer);
      if (!declared) {
        reasons.push(
          `${stale.has(pointer) ? 'Stale declaration for' : 'Undeclared'} public API delta: ${pointer}`,
        );
      } else if (RELEASE_RANK[declared] < RELEASE_RANK[delta.release]) {
        reasons.push(`Declared ${declared} is lower than actual ${delta.release} at ${pointer}`);
      } else {
        release = highestRelease(release, declared);
      }
    }
  } else if (!validDeclaration && classification.release === 'major') {
    reasons.push('A breaking public API change requires a digest-bound MAJOR declaration');
  } else if (!validDeclaration && classification.changes.length > 0) {
    reasons.push('Public API changes require a digest-bound declaration');
  } else if (
    validDeclaration &&
    RELEASE_RANK[validDeclaration.release] < RELEASE_RANK[classification.release]
  ) {
    reasons.push(
      `Declared ${validDeclaration.release} is lower than actual ${classification.release}`,
    );
  }
  for (const path of classification.newRootSymbols) {
    reasons.push(`${path} is a new symbol in the frozen legacy root barrel`);
  }
  if (declarations !== undefined || validDeclaration?.release === 'major') {
    for (const removal of classification.removals) {
      const reason = removalReason(removal, validBaseline, publishedTokens);
      if (reason) reasons.push(reason);
    }
  }
  for (const change of classification.changes) {
    if (change.packageName === null) {
      reasons.push(`${change.path} is an unknown global or unowned public-surface change`);
    }
  }

  return {
    ...classification,
    release,
    decision: reasons.length === 0 ? 'passed' : 'blocked',
    reasons,
  };
}
