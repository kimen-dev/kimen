import 'vitest/browser';
import type { ExampleLocation } from './axe-known-findings';

export interface PaintClip {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type CapturePaint = (clip: PaintClip, scale?: number) => Promise<string>;

export interface ExpectedExampleGlyph {
  label: string;
  name?: string;
}

export interface ExampleAudit {
  readonly ready: Promise<number>;
  finish(): Promise<string[]>;
}

export type DocPaginationMode = 'template' | 'authored' | 'script-free';

export interface ExampleAudit {
  readonly ready: Promise<number>;
  finish(): Promise<string[]>;
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    captureLabelPaint: CapturePaint;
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
