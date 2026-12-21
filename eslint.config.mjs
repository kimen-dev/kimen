// Kimen deterministic layer: ESLint flat config (constitution Art. X).
// ESLint is the linter authority; Biome formats (stylistic rules stay off here).
// TODO(Fase 2): add @stencil-community/eslint-plugin when packages/elements has
// real components (requires type-aware tsx parsing per package).
import js from '@eslint/js';
import nxPlugin from '@nx/eslint-plugin';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import tseslint from 'typescript-eslint';
import nativeLint from './packages/react-native/scripts/native-lint.mjs';
import nativeTests from './packages/react-native/native-test-discovery.json' with { type: 'json' };

const moduleBoundaries = {
  enforceBuildableLibDependency: true,
  // The standalone server bundles the same DOM-free chart geometry.
  allow: [
    // The native build validates this package-private glyph specifier.
    '^#kimen-glyph/[a-z0-9]+(?:-[a-z0-9]+)*$',
    '^\\.\\./\\.\\./elements/src/components/ki-chart/chart-(data|donut|format|grid|model|plot|static-ranking|svg|types)\\.js$',
    // The on-demand export bundles the same Scene contracts and player timing.
    '^(?:\\.\\./){3,4}animation/dist/(?:index|contracts/scene-(?:definition|validation))\\.js$',
    '^(?:\\.\\./){3,4}animation/src/player/(?:player-clock|scene-contrast|scene-theme)\\.js$',
  ],
  depConstraints: [
    {
      sourceTag: 'scope:tokens',
      onlyDependOnLibsWithTags: [],
    },
    {
      sourceTag: 'scope:elements',
      onlyDependOnLibsWithTags: ['scope:tokens'],
    },
    {
      sourceTag: 'scope:animation',
      onlyDependOnLibsWithTags: ['scope:tokens'],
    },
    {
      sourceTag: 'scope:catalog',
      onlyDependOnLibsWithTags: ['scope:tokens'],
    },
    {
      sourceTag: 'scope:emitter',
      onlyDependOnLibsWithTags: ['scope:catalog'],
    },
    {
      sourceTag: 'scope:adapter',
      onlyDependOnLibsWithTags: ['scope:catalog', 'scope:elements'],
    },
    {
      sourceTag: 'scope:native',
      onlyDependOnLibsWithTags: ['scope:tokens'],
    },
    {
      sourceTag: 'scope:native-gallery',
      onlyDependOnLibsWithTags: ['scope:native'],
    },
    {
      sourceTag: 'scope:wrapper',
      onlyDependOnLibsWithTags: ['scope:elements'],
    },
    {
      // The MCP server (spec 038) composes the GenUI layer: it may
      // read the catalog, emitter, protocol adapters and token checker.
      sourceTag: 'scope:server',
      onlyDependOnLibsWithTags: ['scope:catalog', 'scope:emitter', 'scope:adapter', 'scope:tokens'],
    },
  ],
};

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '.nx/**',
      '**/*.md',
      '.specify/**',
      '.claude/**',
      // Local agent-session tooling; gitignored, but `eslint .` still walks it
      // and its timestamp droppings can carry code-like extensions (.ts).
      '.remember/**',
      // Founder-private working area (.gitignore); CI never sees it, but
      // `eslint .` walks it on founder machines and design-tool exports
      // carry code-like extensions (.js) outside any tsconfig project.
      'internal/**',
      '**/loader/**',
      '**/generated/**',
      'packages/animation/loader/**',
      'packages/animation/src/components.d.ts',
      // Generated per-icon package modules. Lint their source generator.
      'packages/elements/icons/**',
      // Generated locale pack modules (scripts/generate-locales.mjs).
      'packages/elements/locales/**',
      // Generated framework wrappers (spec 034, Art. I): produced by the
      // Stencil output targets, drift-gated by wrappers-sync, never
      // hand-edited — the hand-written entry shells stay linted.
      'packages/react/src/components.ts',
      'packages/react/src/next.ts',
      'packages/react/src/ki-*.ts',
      'packages/vue/src/index.ts',
      'packages/vue/src/ki-*.ts',
      'packages/angular/src/directives/**',
      '**/www/**',
      '**/storybook-static/**',
      'site-dist/**',
      'reports/**',
      // Astro generated types for the docs site (site/docs/.astro); gitignored
      // build artifacts, same class as **/generated/**.
      '**/.astro/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Public APIs never expose `any` (constitution, Technology Standards)
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'error',
      // Import hygiene: no barrels is enforced by Nx boundaries + knip
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'jsx-a11y': jsxA11y },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // Stencil classic JSX: `h` is the factory, referenced implicitly by the transform
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^(h|Fragment)$' }],
      // render() JSX return is idiomatic Stencil; the public API surface is props+JSDoc
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      // Known type-aware friction with Stencil's JSX factory under projectService;
      // tsc -p packages/elements (gates typecheck) is the type-safety authority for tsx.
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
    },
  },
  {
    files: ['packages/react-native/src/**/*.{ts,tsx}'],
    plugins: { native: nativeLint },
    rules: {
      ...Object.fromEntries(
        Object.keys(jsxA11y.flatConfigs.recommended.rules).map((rule) => [rule, 'off']),
      ),
      'native/styles': 'error',
      'native/visible-text': 'error',
    },
  },
  {
    plugins: { '@nx': nxPlugin },
    rules: {
      // Art. IV/VIII mechanical enforcement: no cross-package leakage, adapters isolated
      '@nx/enforce-module-boundaries': ['error', moduleBoundaries],
    },
  },
  {
    // The negative type fixture has its own compiler project.
    files: ['packages/react/tests/fixtures/bad-usage.tsx'],
    languageOptions: {
      parserOptions: {
        projectService: false,
        project: 'packages/react/tests/fixtures/tsconfig.bad.json',
      },
    },
  },
  {
    // These copyable consumer examples exercise the published React entry points.
    files: ['packages/react/tests/examples/**/*.tsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [...moduleBoundaries.allow, '^@kimen/react/ki-[a-z0-9]+(?:-[a-z0-9]+)*$'],
        },
      ],
    },
  },
  {
    // Run both guides against the same isolated tarball fixture.
    files: ['packages/mcp-server/scripts/check-consumer-example.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./adapter-mcp-apps/scripts/check-consumer-example\\.mjs$',
          ],
        },
      ],
    },
  },
  {
    // Build-time access to the web token compiler. Native view sources keep the regular boundaries.
    files: ['packages/react-native/scripts/tokens/*.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./\\.\\./tokens/(?:style-dictionary\\.config|scripts/(?:component-sheets|theme-stylesheet)|theme-checker/(?:color-value|consumer-data))\\.mjs$',
          ],
        },
      ],
    },
  },
  {
    // Both size gates use the release pack checker gzip compressor.
    files: [
      'packages/react-native/scripts/size.mjs',
      'packages/react-native/scripts/size-compressor.spec.mjs',
    ],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./\\.\\./scripts/lib/packed-tarball-size\\.mjs$',
          ],
        },
      ],
    },
  },
  {
    // The compiled Next acceptance uses the same workspace matrix as Elements.
    // Both imports are test harnesses and are absent from published outputs.
    files: ['packages/react/tests/next-in-process.test.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./elements/scripts/ssr-example-acceptance\\.mjs$',
            '^\\./fixtures/next/in-process\\.mjs$',
          ],
        },
      ],
    },
  },
  {
    // The copied App Router fixture is JavaScript and has no TS project.
    files: ['packages/react/tests/fixtures/next/app/ssr-matrix/route.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { Response: 'readonly' } },
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [...moduleBoundaries.allow, '^@kimen/elements/hydrate$'],
        },
      ],
    },
  },
  {
    // By-name glyph registrations go through the native build's reviewed source boundary.
    files: [
      'packages/react-native/src/ki-meter.tsx',
      'packages/react-native/src/ki-pagination.tsx',
    ],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [...moduleBoundaries.allow, '^\\.\\./\\.\\./elements/icons/[a-z][a-z0-9-]*\\.js$'],
        },
      ],
    },
  },
  {
    // These private type references are emitted inside the native package.
    // Runtime imports still resolve through the reviewed shared source boundary.
    files: [
      'packages/react-native/src/genui.tsx',
      'packages/react-native/src/genui-plan.ts',
      'packages/react-native/src/genui-surface-registry.ts',
    ],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./catalog/src/(?:action-detail|chart-props|prepare|validate)\\.js$',
          ],
        },
      ],
    },
  },
  {
    // Generate the native map from the existing catalog artifact.
    files: ['packages/react-native/scripts/genui-map.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./catalog/src/generated/catalog-structure\\.ts$',
          ],
        },
      ],
    },
  },
  {
    // The affected selector and native evidence gate share native-only spec discovery.
    files: ['packages/react-native/scripts/native-traceability.mjs'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./\\.\\./scripts/lib/native-spec-path\\.mjs$',
          ],
        },
      ],
    },
  },
  {
    files: [`packages/react-native/${nativeTests.pattern}`],
    plugins: { native: nativeLint },
    rules: { 'native/direct-jest-registration': 'error' },
  },
  {
    // Exercise public package specifiers as a native app resolves them.
    files: [
      'packages/react-native/tests/**/*.{ts,tsx}',
      'packages/react-native/scripts/fixtures/genui-ten-tags.ts',
      'packages/react-native/scripts/idna-bundle.spec.mjs',
    ],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          allow: [
            ...moduleBoundaries.allow,
            '^@kimen/react-native/(?:genui(?:-inventory|-offer|/all)?|ki-[a-z0-9-]+|locale(?:-subdivisions|s/[a-z0-9-]+)?|theme(?:/[a-z0-9-]+){0,2}|icons/[a-z0-9-]+)$',
            '^\\.\\./\\.\\./catalog/tests/fixtures/guarded-specs\\.js$',
            // App fixtures use the built catalog's registration and entry types.
            '^(?:\\.\\./){2,3}catalog/dist/(?:index|register|validate)\\.js$',
            '^\\.\\./\\.\\./elements/browser-tests/fixtures/idna-hosts\\.js$',
            '^\\.\\./\\.\\./elements/browser-tests/fixtures/select-value-cases\\.js$',
          ],
        },
      ],
    },
  },
  {
    // Config and script files: relax type-aware rules (not part of shipped code)
    files: [
      '**/*.mjs',
      '**/*.config.ts',
      'packages/react-native/*.config.cjs',
      'tools/react-native-gallery/*.config.cjs',
      '.github/scripts/**/*.cjs',
      'scripts/**',
      'tools/**',
      'packages/*/scripts/**',
      '**/.storybook/**',
      'packages/elements/stencil-env.d.ts',
    ],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        URL: 'readonly',
        console: 'readonly',
        process: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
    },
  },
  {
    files: ['tools/react-native-gallery/**/*.{ts,tsx,cjs}'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          ...moduleBoundaries,
          // The private gallery reuses the native Jest setup and checks the raw manifest.
          allow: [
            ...moduleBoundaries.allow,
            '^\\.\\./\\.\\./packages/react-native/(?:babel|jest)\\.config\\.cjs$',
            '^\\.\\./\\.\\./\\.\\./packages/react-native/(?:native-components\\.json|tests/(?:animation|screen-reader)-support)$',
            // The value audit shares the DOM-free linear activity fraction.
            '^\\.\\./\\.\\./\\.\\./packages/elements/src/components/ki-progress/ki-progress\\.math$',
          ],
        },
      ],
    },
  },
  {
    // Browser specs intentionally import built custom-element JS from dist.
    // tsc still checks the test source; these imports are validated by build gates.
    files: ['packages/elements/browser-tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
    },
  },
  {
    // Public site page script: plain browser ES module, outside any tsconfig
    // project (the landing ships no TypeScript; tokens do the heavy lifting)
    files: ['site/**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: {
      globals: {
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        IntersectionObserver: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
    },
  },
  {
    // Nx generators and trusted GitHub controllers are loaded through CommonJS.
    files: [
      'tools/**/*.js',
      '.github/scripts/**/*.cjs',
      'packages/react-native/*.config.cjs',
      'tools/react-native-gallery/*.config.cjs',
    ],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        require: 'readonly',
        module: 'writable',
        exports: 'writable',
        __dirname: 'readonly',
        process: 'readonly',
        console: 'readonly',
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
);
