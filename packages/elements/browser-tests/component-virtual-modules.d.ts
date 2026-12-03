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
  // Ambient declarations cannot import a relative module with an import statement.
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  export const componentFixtures: Record<string, import('./visual/galleries').ComponentFixture>;
}

declare module 'virtual:kimen-animation-docs' {
  const docs: {
    components: {
      tag: string;
      events: { event: string; bubbles: boolean; composed: boolean; cancelable: boolean }[];
    }[];
  };
  export default docs;
}

declare module 'virtual:kimen-doc-example-contracts' {
  const contracts: ReadonlyMap<
    string,
    {
      packageName: 'elements' | 'animation';
      attributes: readonly string[];
      slots: readonly string[];
    }
  >;
  export default contracts;
}
