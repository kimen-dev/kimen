export interface KiFileTreeFile {
  path: string;
  status?: 'added' | 'modified' | 'deleted';
  size?: number;
  content?: string;
  language?: string;
  highlight?: string;
}

export interface FileNode {
  path: string;
  name: string;
  children?: FileNode[];
  file?: KiFileTreeFile;
}

function segments(path: string): string[] | undefined {
  const parts = path.split('/');
  return parts.length <= 64 && parts.every((name) => name && name !== '.' && name !== '..')
    ? parts
    : undefined;
}

function isFile(value: unknown): value is KiFileTreeFile {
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

export function readFiles(source: string): KiFileTreeFile[] {
  try {
    const data: unknown = JSON.parse(source);
    return Array.isArray(data) ? data.filter(isFile) : [];
  } catch {
    return [];
  }
}

export function fileHierarchy(files: readonly KiFileTreeFile[]): FileNode[] {
  const root: FileNode[] = [];
  const folders = new Map<string, FileNode[]>();
  const leaves = new Set<string>();
  for (const file of files) {
    if (!isFile(file) || leaves.has(file.path)) continue;
    const parts = file.path.split('/');
    const name = parts.pop() ?? '';
    let children = root;
    let path = '';
    for (const folder of parts) {
      path = path ? `${path}/${folder}` : folder;
      let next = folders.get(path);
      if (!next) {
        next = [];
        folders.set(path, next);
        children.push({ path, name: folder, children: next });
      }
      children = next;
    }
    leaves.add(file.path);
    children.push({ path: file.path, name, file });
  }
  return root;
}
