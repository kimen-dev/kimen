/** The stable code of an error or advisory produced by the theme checker. */
export type ThemeFindingCode =
  | 'unknown-token'
  | 'private-token'
  | 'unitless-dimension'
  | 'type-mismatch'
  | 'unread-token'
  | 'unblurred-translucent-panel'
  | 'mode-token'
  | 'invalid-css'
  | 'unreadable-file';

/** A finding with a one-based source location and a suggested fix. */
export interface ThemeFinding {
  readonly code: ThemeFindingCode;
  readonly severity: 'error' | 'warning';
  readonly file: string;
  readonly line: number;
  readonly column: number;
  readonly token?: string;
  readonly fix: string;
}

/** Findings returned when the onmars component rules are enabled. */
export interface OnmarsThemeFinding extends Omit<ThemeFinding, 'code'> {
  readonly code:
    | ThemeFindingCode
    | 'onmars-round'
    | 'onmars-control-height'
    | 'onmars-control-radius'
    | 'onmars-shadow'
    | 'onmars-status-tone'
    | 'onmars-action-states';
}

/** Check CSS against the public tokens of the installed Kimen version. */
export function checkTheme(
  css: string,
  options: { readonly file?: string; readonly theme: 'onmars' },
): OnmarsThemeFinding[];
export function checkTheme(css: string, options?: { readonly file?: string }): ThemeFinding[];
