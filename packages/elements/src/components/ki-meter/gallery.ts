import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--ki-space-5xl)" lang="en-US">
    <div style="display:grid;gap:var(--ki-space-5xl)">
      <ki-meter label="Storage" value="72" max="100" unit="GB"></ki-meter>
      <ki-meter label="API quota" value="92" max="100" unit="%" tone="warning" status="Near the monthly limit"></ki-meter>
      <ki-meter label="Flat bar" value="72" max="100" unit="GB" style="--ki-meter-track-radius:2px;--ki-meter-indicator-radius:2px;--ki-meter-track-edge-width:0px;--ki-meter-track-size:6px"></ki-meter>
      <ki-meter label="Response time" variant="bullet" value="380" max="800" target="450" bands="450,600" unit="ms"></ki-meter>
    </div>
    <div style="display:grid;gap:var(--ki-space-5xl)">
      <ki-meter label="Eval score" variant="gauge" value="88" target="85" tone="success" status="Above target"></ki-meter>
      <ki-meter label="Error budget used" variant="gauge" value="100" unit="%" tone="danger" status="Limit reached"></ki-meter>
    </div>
  </div>`,
} satisfies VisualGallery;
