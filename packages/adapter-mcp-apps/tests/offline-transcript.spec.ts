// @spec:228-ki-transcript
import { expect, it } from 'vitest';
import { preflightUiSpec } from '@kimen/catalog';
import { type BridgeRefusal, createSurfaceBridge, defineKimenSurface } from '../src/index.js';
import { initializeResult, toolResult } from './spec-messages.js';

const src = 'https://example.test/recording.vtt';
const segments = JSON.stringify([{ start: 0, end: 4, text: 'Inline caption' }]);
const transcript = (props: Record<string, string>) => ({
  root: { component: 'ki-transcript', id: 'captions', props },
  version: 1,
});

it.each([{ src }, { src, segments: 'invalid' }, {}])(
  'S7: refuses a transcript without inline segments on the server and in the bridge (%j)',
  (props) => {
    const spec = transcript(props);
    const surface = document.createElement('main');
    const onRefusal = (refusal: BridgeRefusal) => refusals.push(refusal);
    const refusals: BridgeRefusal[] = [];
    const bridge = createSurfaceBridge({ onRefusal, send: () => undefined, surface });
    bridge.start();
    bridge.receive(initializeResult(1));

    expect(preflightUiSpec(spec).ok).toBe(true);
    expect(defineKimenSurface().validate(spec)).toMatchObject({
      ok: false,
      diagnostics: [{ rule: 'missing-required-prop', path: 'root.props.segments' }],
    });
    expect(bridge.receive(toolResult(spec)).ok).toBe(false);
    expect(refusals).toHaveLength(1);
    expect(refusals[0]?.reason).toBe('missing-required-prop');
    expect(refusals[0]?.detail).toContain('inline segments');
    expect(surface.childElementCount).toBe(0);
    expect(defineKimenSurface().validate(transcript({ src, segments })).ok).toBe(true);
    expect(bridge.receive(toolResult(transcript({ src, segments }))).ok).toBe(true);
    expect(surface.querySelector('ki-transcript')?.getAttribute('segments')).toBe(segments);

    // An update is independently validated against the new live tree.
    const update = toolResult(transcript({ segments }), undefined, {
      baseRevision: 1,
      batch: { ops: [{ op: 'set', id: 'captions', props: { segments: 'invalid' } }] },
    });
    expect(bridge.receive(update).ok).toBe(true);
    expect(refusals).toContainEqual(
      expect.objectContaining({ reason: 'update-not-applied', value: 'missing-required-prop' }),
    );
    expect(surface.querySelector('ki-transcript')?.getAttribute('segments')).toBe(segments);
  },
);
