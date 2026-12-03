import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    auditDocExample(html: string, setup?: string, expectedIcon?: string): Promise<string[]>;
  }
}
