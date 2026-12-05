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

export type DocPaginationMode = 'template' | 'authored' | 'script-free';

declare module 'vitest/browser' {
  interface BrowserCommands {
    followDocPagination(
      html: string,
      mode: DocPaginationMode,
    ): Promise<{
      language: string | null;
      registered: boolean;
      linkCount: number;
      buttonCount: number;
      previous: { rel: string | null; href: string | null };
      next: { rel: string | null; href: string | null };
      numberedHref: string | null;
      destination: string;
    }>;
    auditDocExample(
      html: string,
      setup?: string,
      expectedGlyph?: ExpectedExampleGlyph,
      location?: ExampleLocation,
      mode?: 'standalone',
    ): Promise<string[]>;
  }
}
