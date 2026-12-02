export interface AnimationLoaderOptions {
  exclude?: readonly string[];
}
/** Register Animation elements encountered in this document and in later insertions. */
export declare function defineCustomElements(window?: Window, options?: AnimationLoaderOptions): Promise<void>;
/** Set the nonce applied to injected styles. */
export declare function setNonce(nonce: string): void;
/** Retained for compatibility with the registration loader. */
export declare function applyPolyfills(): Promise<void>;

/** Watches an application-owned shadow root or element and awaits its existing definitions. */
export declare function observeRoot(root: ShadowRoot | Element): Promise<void>;
