import { expect, it } from 'vitest';

import { DialogPresentationQueue } from './ki-dialog.render-queue';

it.each(['presented', 'canceled'] as const)(
  'preserves request order when a render-blocked presentation is %s',
  (settlement) => {
    const queue = new DialogPresentationQueue();
    const order: string[] = [];
    let resume!: (complete: () => void) => void;

    queue.run(() => {
      order.push('A');
      queue.run(() => {
        resume = queue.hold();
      });
      queue.run(() => order.push('C'));
    });
    expect(order).toEqual(['A']);

    resume(() => {
      order.push(`B ${settlement}`);
      queue.run(() => order.push('D'));
    });
    expect(order).toEqual(['A', `B ${settlement}`, 'C', 'D']);
  },
);
