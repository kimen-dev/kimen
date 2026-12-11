import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: '<div style="margin-block-end: 1rem"><p>Press <ki-kbd keys="Mod+K"></ki-kbd> to search.</p></div><div style="margin-block-end: 1rem"><ki-kbd size="sm" keys="Mod+K"></ki-kbd></div><div style="margin-block-end: 1rem"><ki-kbd keys="Ctrl+Shift+Enter"></ki-kbd></div><div style="margin-block-end: 1rem"><ki-kbd keys="Esc"></ki-kbd></div><div style="margin-block-end: 1rem"><ki-kbd keys="Ctrl++"></ki-kbd></div><div style="margin-block-end: 1rem"><ki-kbd combined keys="Option+Space"></ki-kbd></div>',
  width: 500,
} satisfies VisualGallery;
