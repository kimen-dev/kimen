const optionalComponent = /^kimen-optional:(ki-[a-z][a-z0-9-]+)$/u;

function isDirectEntry(output: { hoistTransitiveImports?: boolean; entryFileNames?: unknown }) {
  return output.hoistTransitiveImports === false && output.entryFileNames === '[name].js';
}

// The direct entries register optional children on demand. The Stencil lazy
// loader already registers all tags and loads each implementation on demand.
export const optionalComponentImports = {
  name: 'kimen-optional-component-imports',
  resolveId(id: string) {
    return optionalComponent.test(id) ? { id, external: true } : null;
  },
  outputOptions<
    T extends {
      hoistTransitiveImports?: boolean;
      entryFileNames?: unknown;
      paths?: Record<string, string> | ((id: string) => string);
    },
  >(options: T) {
    if (!isDirectEntry(options)) return null;
    const { paths } = options;
    return {
      ...options,
      paths(id: string) {
        const tag = optionalComponent.exec(id)?.[1];
        if (tag) return `./${tag}.js`;
        return typeof paths === 'function' ? paths(id) : (paths?.[id] ?? id);
      },
    };
  },
  renderDynamicImport({
    targetModuleId,
    format,
  }: {
    targetModuleId: string | null;
    format: string;
  }) {
    // Rollup has already translated the external id for direct ESM paths.
    // The lazy outputs also build ESM, so rewrite their call using the id in
    // renderChunk after output paths have been applied.
    if (!targetModuleId || !optionalComponent.test(targetModuleId) || format === 'es') return null;
    return { left: '(() => Promise.resolve({defineCustomElement(){}}))(', right: ')' };
  },
  renderChunk(
    code: string,
    _chunk: unknown,
    output: { hoistTransitiveImports?: boolean; entryFileNames?: unknown },
  ) {
    if (isDirectEntry(output) || !code.includes('kimen-optional:')) return null;
    const rewritten = code
      .replace(
        /import\(\s*['"]kimen-optional:ki-[a-z0-9-]+['"]\s*\)/gu,
        'Promise.resolve({defineCustomElement(){}})',
      )
      .replace(
        /\(\(\) => Promise\.resolve\(\{defineCustomElement\(\)\{\}\}\)\)\(\s*['"]kimen-optional:ki-[a-z0-9-]+['"]\s*\)/gu,
        'Promise.resolve({defineCustomElement(){}})',
      );
    return { code: rewritten, map: { mappings: '' } };
  },
};
