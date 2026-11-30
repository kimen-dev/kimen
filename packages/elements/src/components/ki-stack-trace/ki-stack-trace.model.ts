/** Parsed source location passed to the host's source-link resolver. */
export interface KiStackFrameLocation {
  file: string;
  line: number;
  column: number;
}

interface TraceLine {
  raw: string;
  internal: boolean;
  file?: string;
  location?: KiStackFrameLocation;
  before?: string;
  label?: string;
  after?: string;
}

export function parseStackTrace(trace: string): TraceLine[] {
  if (!trace.trim()) return [];
  return trace
    .trimEnd()
    .split(/\r\n?|\n/u)
    .map((raw) => {
      const match = /^(\s*at\s+(?:[^()]+ \()?)((?:[^()]+?):(\d+):(\d+))(\)?)$/u.exec(raw);
      if (!match) return { raw, internal: /^\s*at\s+.*\bnode:internal\b/u.test(raw) };
      const [, before = '', label = '', line = '', column = '', after = ''] = match;
      const file = label.slice(0, -`:${line}:${column}`.length);
      const internal = file.startsWith('node:') || /(?:^|[/\\])node_modules[/\\]/u.test(file);
      return {
        raw,
        before,
        label,
        after,
        file,
        internal,
        location: { file, line: Number(line), column: Number(column) },
      };
    });
}
