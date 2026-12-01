import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    referenceGateArmed(): Promise<boolean>;
    captureScenePng(): Promise<string>;
    emulateReducedMotion(value: 'no-preference' | 'reduce' | null): Promise<void>;
  }
}
