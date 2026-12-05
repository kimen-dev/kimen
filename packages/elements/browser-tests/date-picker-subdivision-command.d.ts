import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    holdDatePickerSubdivisionChunk(): Promise<void>;
    datePickerSubdivisionChunkRequested(): Promise<boolean>;
    releaseDatePickerSubdivisionChunk(): Promise<void>;
  }
}
