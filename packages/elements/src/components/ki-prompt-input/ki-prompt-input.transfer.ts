export type FileBatch = Iterable<File> & { readonly length: number };

interface FileTransferData {
  files: FileBatch;
  items: Iterable<Pick<DataTransferItem, 'getAsFile'>>;
}

export function transferFiles({ files, items }: FileTransferData): FileBatch {
  if (files.length) return files;
  return Array.from(items, (item) => item.getAsFile()).filter((file) => file !== null);
}
