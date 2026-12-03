// The suite does not load `vite/client` types. Declare the eager raw-text
// and lazy module discovery used by the browser specs.
interface ImportMeta {
  glob<T>(
    pattern: string,
    options: { query: '?raw'; import: 'default'; eager: true },
  ): Record<string, T>;
  glob<T>(pattern: string): Record<string, () => Promise<T>>;
}
