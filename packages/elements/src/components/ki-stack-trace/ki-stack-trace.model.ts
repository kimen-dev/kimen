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
      const prefix = /^\s*at[\t ]+(?:async[\t ]+)?/u.exec(raw)?.[0];
      if (!prefix) return { raw, internal: false };
      const frame = raw.slice(prefix.length);
      const wrapper = frame.endsWith(')') ? frame.indexOf(' (') : -1;
      const before = wrapper === -1 ? prefix : prefix + frame.slice(0, wrapper + 2);
      const after = wrapper === -1 ? '' : ')';
      const label = raw.slice(before.length, raw.length - after.length);
      const match = /^(.+):(\d+):(\d+)$/u.exec(label);
      const file = match?.[1];
      if (!file || file.startsWith('eval at ') || file.endsWith(', <anonymous>')) {
        return { raw, internal: /\bnode:internal\b/u.test(frame) };
      }
      const [, , line, column] = match;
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
