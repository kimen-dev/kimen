declare module 'kimen:animation-inventory' {
  export const definitions: ReadonlyMap<
    string,
    {
      readonly tag: string;
      // Ambient declarations cannot use a relative import declaration.
      // eslint-disable-next-line @typescript-eslint/consistent-type-imports
      readonly definition: import('../../../animation/dist/index.js').SceneDefinition<unknown>;
    }
  >;
}

declare module 'kimen:animation-elements' {
  export const registerScenes: () => void;
}

declare module 'kimen:animation-css' {
  export const stageCss: string;
}
