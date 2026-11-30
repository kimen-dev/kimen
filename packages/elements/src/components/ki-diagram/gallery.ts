import type { VisualGallery } from '../../../browser-tests/visual/galleries';

const flow = `flowchart LR
A([Agent]) --&gt; B[Emitter] --&gt; C{Valid?}
C -- Yes --&gt; D((Render))
C -- No --&gt; E(Repair) --&gt; B`;
const sequence = `sequenceDiagram
participant U as Reader
participant S as Service
U-&gt;&gt;S: Request
S--&gt;&gt;U: Result`;
const state = `stateDiagram-v2
[*] --&gt; Open
Open --&gt; Closed: Archive
Closed --&gt; [*]`;

export default {
  width: 1060,
  html: `
    <style>
      .diagram-gallery {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) minmax(0, 2fr);
        gap: var(--ki-space-3xl);
        align-items: start;
      }
      .diagram-gallery > :first-child { grid-column: span 2; }
      @container (inline-size < 48rem) {
        .diagram-gallery { grid-template-columns: minmax(0, 1fr); }
        .diagram-gallery > :first-child { grid-column: auto; }
      }
    </style>
    <div style="container-type:inline-size">
      <div class="diagram-gallery">
        <ki-diagram heading="UI pipeline" description="A drawing can loop back for repair.">${flow}</ki-diagram>
        <ki-diagram heading="Order state" description="An order closes when archived.">${state}</ki-diagram>
        <ki-diagram heading="Request and reply" description="Read the messages from top to bottom.">${sequence}</ki-diagram>
        <ki-diagram view="source" heading="UI pipeline" description="Inspect the source.">${flow}</ki-diagram>
        <ki-diagram heading="Draft process" description="Check the draft syntax.">flowchart LR
A --&gt; B
subgraph Draft</ki-diagram>
      </div>
    </div>`,
} satisfies VisualGallery;
