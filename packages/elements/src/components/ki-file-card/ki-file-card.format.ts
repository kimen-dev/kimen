const units = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export function formatFileSize(bytes: number | undefined, locale: string | undefined): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '';
  const index = Math.min(units.length - 1, Math.floor(Math.log10(Math.max(1, bytes)) / 3));
  try {
    const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
      bytes / 1000 ** index,
    );
    return `${value} ${units[index] ?? units[0]}`;
  } catch {
    return formatFileSize(bytes, undefined);
  }
}

export function fileIcon(type: string, name: string): string {
  const format = ((type ? type.split('/').pop() : name.split('.').pop()) ?? '').toLowerCase();
  if (
    [
      'csv',
      'tsv',
      'xls',
      'xlsx',
      'vnd.ms-excel',
      'vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ].includes(format)
  )
    return 'table';
  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(format))
    return 'image';
  if (type.startsWith('video/') || ['mp4', 'mov', 'webm'].includes(format)) return 'video';
  if (type.startsWith('audio/') || ['mp3', 'wav', 'ogg'].includes(format)) return 'music';
  if (type.startsWith('text/') || ['pdf', 'txt', 'md', 'markdown', 'doc', 'docx'].includes(format))
    return 'file-text';
  return 'file';
}
