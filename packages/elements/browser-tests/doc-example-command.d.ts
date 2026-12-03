import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    auditDocExample(html: string): Promise<string[]>;
  }
}
