declare module '*?raw' {
  const content: string;
  export default content;
}

declare module '*.css?inline' {
  const content: string;
  export default content;
}

interface ImportMeta {
  glob<Value>(
    pattern: string,
    options: { eager: true; query: '?raw'; import: 'default' },
  ): Record<string, Value>;
}
