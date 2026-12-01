declare module '*?raw' {
  const contents: string;
  export default contents;
}

declare module '*?inline' {
  const contents: string;
  export default contents;
}

declare module '*?url' {
  const url: string;
  export default url;
}

interface ImportMeta {
  glob<Value>(
    pattern: string,
    options: { import: string; eager: true; query?: string },
  ): Record<string, Value>;
}

declare module 'virtual:kimen-component-registrations' {
  export interface BrowserComponentEntry {
    readonly tag: `ki-${string}`;
    readonly packageName: 'elements' | 'animation';
    readonly tokenSheet: string;
  }
  export const componentEntries: readonly BrowserComponentEntry[];
  export const componentTags: readonly `ki-${string}`[];
  export function defineAllComponents(): void;
}

declare module 'virtual:kimen-component-fixtures' {
  // eslint-disable-next-line @nx/enforce-module-boundaries -- Workspace-only browser harness contract.
  import type { ComponentFixture } from '../../elements/browser-tests/visual/galleries.js';
  export const componentFixtures: Readonly<Record<string, ComponentFixture>>;
}
