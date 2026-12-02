import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateForcedColors(forcedColors: 'active' | 'none' | null): Promise<void>;
    referenceGateArmed(): Promise<boolean>;
    captureScenePng(): Promise<string>;
    emulateReducedMotion(value: 'no-preference' | 'reduce' | null): Promise<void>;
  }
}
