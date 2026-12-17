import { render } from '@stencil/core';
import type { StoryContext, StoryObj } from '@stencil/storybook-plugin';

/** Mount a story's actual markup without starting the Storybook application. */
export function renderStory<Args>(
  canvasElement: HTMLElement,
  story: StoryObj<Args>,
  defaults: Args,
): void {
  const args = { ...defaults, ...story.args };
  if (!story.render) throw new Error('Expected a custom story renderer');
  const surface = document.createElement('div');
  canvasElement.append(surface);
  render(story.render(args, { args, canvasElement } as StoryContext<Args>), surface);
}
