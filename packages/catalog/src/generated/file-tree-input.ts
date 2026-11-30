// GENERATED from packages/elements/src/utils/file-tree-input.ts.
export interface KiFileTreeFile {
  path: string;
  status?: 'added' | 'modified' | 'deleted';
  size?: number;
  content?: string;
  language?: string;
  highlight?: string;
}

function segments(path: string): string[] | undefined {
  const parts = path.split('/');
  return parts.length <= 64 && parts.every((name) => name && name !== '.' && name !== '..')
    ? parts
    : undefined;
}

export function isFile(value: unknown): value is KiFileTreeFile {
  if (!value || typeof value !== 'object') return false;
  const file = value as Partial<KiFileTreeFile>;
  return (
    typeof file.path === 'string' &&
    segments(file.path) !== undefined &&
    (file.status === undefined || ['added', 'modified', 'deleted'].includes(file.status)) &&
    (file.size === undefined || (Number.isFinite(file.size) && file.size >= 0)) &&
    [file.content, file.language, file.highlight].every(
      (part) => part === undefined || typeof part === 'string',
    )
  );
}
