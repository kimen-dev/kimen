import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    holdDatePickerSubdivisionChunk(reject?: boolean): Promise<void>;
    datePickerSubdivisionChunkRequested(): Promise<boolean>;
    releaseDatePickerSubdivisionChunk(): Promise<void>;
  }
}
