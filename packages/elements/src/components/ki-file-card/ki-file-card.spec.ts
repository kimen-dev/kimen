import { expect, it } from 'vitest';
import { fileIcon, formatFileSize } from './ki-file-card.format';

it('formats decimal file sizes using the requested locale', () => {
  expect(formatFileSize(0, 'en')).toBe('0 B');
  expect(formatFileSize(1468006, 'en')).toBe('1.5 MB');
  expect(formatFileSize(1250, 'es')).toBe('1,3 KB');
  expect(formatFileSize(999999, 'en')).toBe('1 MB');
  expect(formatFileSize(999949, 'en')).toBe('999.9 KB');
  expect(formatFileSize(-1, 'en')).toBe('');
});

it('recognizes media types and falls back to the file extension', () => {
  expect(fileIcon('text/csv', 'table')).toBe('table');
  expect(fileIcon('', 'recording.mov')).toBe('video');
  expect(fileIcon('image/png', 'image')).toBe('image');
  expect(fileIcon('', 'unknown')).toBe('file');
});
