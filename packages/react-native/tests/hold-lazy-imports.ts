import { jest } from '@jest/globals';
import type * as React from 'react';

let pending: Promise<void> | undefined;

export function holdLazyImports(): () => void {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  pending = promise;
  return () => {
    if (pending === promise) pending = undefined;
    resolve();
  };
}

export function mockReactWithHeldLazyImports(): typeof React {
  const actual = jest.requireActual<typeof React>('react');
  const lazy: typeof actual.lazy = (load) =>
    actual.lazy(async () => {
      await pending;
      return load();
    });
  return { ...actual, lazy };
}
