import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    holdDatePickerSubdivisionChunk(reject?: boolean, retry?: boolean): Promise<void>;
    datePickerSubdivisionChunkRequested(): Promise<boolean>;
    releaseDatePickerSubdivisionChunk(): Promise<void>;
  }
}
