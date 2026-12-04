import 'vitest/browser';
import type { ExampleLocation } from './axe-known-findings';

export interface ExpectedExampleGlyph {
  label: string;
  name?: string;
}

export interface ExampleAudit {
  readonly ready: Promise<number>;
  finish(): Promise<string[]>;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    auditDocExample(
      html: string,
      setup?: string,
      expectedGlyph?: ExpectedExampleGlyph,
      location?: ExampleLocation,
    ): Promise<string[]>;
  }
}
