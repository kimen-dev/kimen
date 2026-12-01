import * as z from 'zod/mini';

import { type BlockMetadata, defineBlock, key, node, rootId, text } from './definition.js';
import { header, intent, part, prompt, promptSlot } from './page-parts.js';

const schema = z.strictObject({
  block: z.literal('chat-welcome'),
  id: rootId,
  question: text,
  prompt: promptSlot,
  history: z.strictObject({
    ...intent.shape,
    newLabel: z.optional(text),
    current: z.optional(key),
    items: z
      .array(
        z.strictObject({
          id: key,
          title: text,
          updated: z.number(),
          pinned: z.optional(z.boolean()),
        }),
      )
      .check(z.maxLength(16)),
  }),
  startersLabel: text,
  starters: z
    .array(z.strictObject({ title: text, description: z.optional(text) }))
    .check(z.minLength(1), z.maxLength(4)),
  caution: text,
});

export const chatWelcomeInfo = {
  description: 'A new-chat prompt with history and up to four starters that fill the draft.',
  whenToUse: 'Welcome someone before the first chat message.',
  whenNotToUse: 'Use agent-workspace when there is already a conversation and artifact.',
  rules:
    'Make starters specific to the workspace. Choosing a starter fills the prompt. Only submitting the prompt sends it.',
  tags: [
    'main',
    'section',
    'div',
    'p',
    'ki-app-shell',
    'ki-page-header',
    'ki-conversation-list',
    'ki-prompt-input',
    'ki-suggestions',
    'ki-suggestion',
  ],
  icons: [],
  example: {
    version: 1,
    actions: ['send', 'open'],
    root: {
      block: 'chat-welcome',
      id: 'welcome',
      question: 'What should we build today?',
      prompt: { label: 'Message', placeholder: 'Ask for a chart or a fix', action: 'send' },
      history: {
        label: 'Chats',
        action: 'open',
        items: [{ id: 'weekly', title: 'Weekly report', updated: 1795900000000 }],
      },
      startersLabel: 'Start with',
      starters: [{ title: 'Chart recent failures', description: 'From the runs table' }],
      caution: 'Check the results before sharing.',
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const chatWelcomeBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const ids = new Set(data.history.items.map(({ id }) => id));
  if (
    ids.size !== data.history.items.length ||
    (data.history.current !== undefined && !ids.has(data.history.current))
  ) {
    return 'Give distinct chat ids and select an existing chat';
  }
  const history = part(context, 'history', {
    ...node('ki-conversation-list', [], {
      label: data.history.label,
      items: JSON.stringify(data.history.items),
      ...(data.history.newLabel !== undefined && { 'new-label': data.history.newLabel }),
      ...(data.history.current !== undefined && { current: data.history.current }),
    }),
    action: data.history.action,
  });
  const main = node(
    context.page ? 'main' : 'section',
    [
      node(
        'div',
        [
          header(context, data.question),
          prompt(context, data.prompt),
          part(
            context,
            'starters',
            node(
              'ki-suggestions',
              data.starters.map((item) =>
                node(
                  'ki-suggestion',
                  [item.title],
                  item.description === undefined ? undefined : { description: item.description },
                ),
              ),
              { label: data.startersLabel, mode: 'fill', variant: 'cards' },
            ),
          ),
          node('p', [data.caution]),
        ],
        { 'data-ki-block-layout': 'welcome-content' },
      ),
    ],
    { 'aria-label': data.question },
  );
  const content = context.page
    ? part(context, 'shell', {
        component: 'ki-app-shell',
        props: { 'navigation-label': data.history.label, 'collapse-at': '760px' },
        slots: { '': [main], nav: [history], header: [node('div')] },
      })
    : node('div', [history, main], { 'data-ki-block-layout': 'welcome-embedded' });
  return {
    ...node('section', [content], { 'data-ki-block-layout': 'chat-welcome' }),
    ...(context.id === undefined ? {} : { id: context.id }),
  };
});
