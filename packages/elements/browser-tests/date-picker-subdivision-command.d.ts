import 'vitest/browser';

declare module 'vitest/browser' {
  interface BrowserCommands {
    holdDatePickerSubdivisionChunk(reject?: boolean, retry?: boolean): Promise<void>;
    datePickerSubdivisionChunkRequested(): Promise<boolean>;
    /** Resolves with the URL once the held chunk is requested. */
    waitForDatePickerSubdivisionChunk(): Promise<string>;
    releaseDatePickerSubdivisionChunk(): Promise<void>;
  }
}
