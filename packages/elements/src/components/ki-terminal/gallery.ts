import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  width: 560,
  html: `
    <ki-terminal command="npm run build" status="success" exit-code="0" duration="8400" output="Compiling&#10;Built the application."></ki-terminal>
    <ki-terminal command="npm test" output="Running tests…"></ki-terminal>
    <ki-terminal command="npm test" status="error" exit-code="1" output="&#27;[31mOne test failed.&#27;[0m"></ki-terminal>
  `,
} satisfies VisualGallery;
