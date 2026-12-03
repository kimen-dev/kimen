import 'vitest/browser';

export interface ExpectedExampleGlyph {
  label: string;
  name?: string;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    auditDocExample(
      html: string,
      setup?: string,
      expectedGlyph?: ExpectedExampleGlyph,
    ): Promise<string[]>;
  }
}
