import { type KiFileTreeFile, isFile } from '../../utils/file-tree-input';

export type { KiFileTreeFile } from '../../utils/file-tree-input';

export interface FileNode {
  path: string;
  name: string;
  children?: FileNode[];
  file?: KiFileTreeFile;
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
