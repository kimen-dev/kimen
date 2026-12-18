import { clonePlain } from '../plain-clone.js';
import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import {
  actionName,
  type BlockMetadata,
  control,
  defineBlock,
  key,
  node,
  pageTitle,
  rootId,
  shell,
  text,
} from './definition.js';
import { chartSlot, plot } from './measurements.js';
import { intent, part, prompt, promptSlot } from './page-parts.js';

const schema = z.strictObject({
  block: z.literal('agent-workspace'),
  id: rootId,
  title: text,
  resizeLabel: text,
  resizable: z.optional(z.boolean()),
  conversation: z.strictObject({
    label: text,
    messages: z
      .array(
        z.strictObject({
          key,
          role: z.enum(['user', 'assistant', 'event']),
          text,
          author: z.optional(text),
          iconName: z.optional(key),
        }),
      )
      .check(z.maxLength(16)),
  }),
  prompt: promptSlot,
  artifact: z.optional(
    z.strictObject({
      kind: z.enum(['chart', 'text', 'html']),
      title: text,
      subtitle: z.optional(text),
      chart: z.optional(chartSlot),
      body: z.optional(text),
      announcement: z.optional(text),
      openLabel: text,
      closeLabel: text,
      download: actionName,
      downloadLabel: text,
      version: z.optional(z.int().check(z.minimum(1), z.maximum(99))),
      versions: z.optional(z.int().check(z.minimum(1), z.maximum(99))),
      changeVersion: z.optional(actionName),
      pin: z.optional(intent),
      dismiss: z.optional(intent),
    }),
  ),
});

export const agentWorkspaceInfo = {
  description: 'Conversation and follow-up composer beside a versioned artifact.',
  whenToUse: 'Show work an agent produced alongside the conversation.',
  whenNotToUse: 'Use chat-welcome for a new conversation or conversation alone for short replies.',
  rules:
    'Give an artifact a closed chart or a body matching text or html kind. Inline HTML previews are sandboxed. Event messages can name a registered icon. Omit the artifact to show only conversation and prompt. A compact surface opens the result in a dialog. Actions go to the host.',
  tags: [
    'main',
    'section',
    'div',
    'p',
    'h1',
    'h2',
    'ki-split-panel',
    'ki-conversation',
    'ki-message',
    'ki-prompt-input',
    'ki-artifact',
    'ki-chart',
    'ki-dialog',
    'ki-button',
    'ki-icon',
  ],
  icons: ['layout-dashboard', 'x', 'database'],
  example: {
    version: 1,
    actions: ['send', 'download'],
    root: {
      block: 'agent-workspace',
      id: 'work',
      title: 'Run analysis',
      resizeLabel: 'Resize conversation',
      conversation: {
        label: 'Conversation',
        messages: [{ key: 'result', role: 'assistant', text: 'Failures rose on Thursday.' }],
      },
      prompt: { label: 'Message', placeholder: 'Ask a follow-up', action: 'send' },
      artifact: {
        kind: 'chart',
        title: 'Failed runs',
        openLabel: 'Open artifact',
        closeLabel: 'Close artifact',
        download: 'download',
        downloadLabel: 'Download',
        chart: {
          type: 'bar',
          title: 'Failures by day',
          description: 'Thursday had 52 failures.',
          data: { rows: [{ label: 'Thu', value: 52 }] },
        },
      },
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const agentWorkspaceBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const item = data.artifact;
  if (
    new Set(data.conversation.messages.map(({ key }) => key)).size !==
    data.conversation.messages.length
  ) {
    return 'Message keys must be distinct';
  }
  const heading = node('div', [pageTitle(context.page, data.title)], {
    'data-ki-block-layout': 'visually-hidden',
  });
  function chat(opener?: UiSpecNode) {
    return node(
      'section',
      [
        part(
          context,
          'conversation',
          node(
            'ki-conversation',
            data.conversation.messages.map((message) =>
              part(
                context,
                `message-${message.key}`,
                node('ki-message', [message.text], {
                  'message-role': message.role,
                  ...(message.author !== undefined && { author: message.author }),
                  ...(message.iconName !== undefined && { 'icon-name': message.iconName }),
                }),
              ),
            ),
            { label: data.conversation.label, 'stick-to-bottom': true },
          ),
        ),
        prompt(context, data.prompt),
        ...(opener === undefined
          ? []
          : [node('div', [opener], { 'data-ki-block-layout': 'compact-only' })]),
      ],
      { 'aria-label': data.conversation.label, 'data-ki-block-layout': 'pane' },
    );
  }
  if (
    data.conversation.messages.some(
      ({ role, iconName }) => iconName !== undefined && role !== 'event',
    )
  ) {
    return 'Give iconName only to event messages';
  }
  if (item === undefined) return shell(context, data.title, 'agent-workspace', [heading, chat()]);
  if (
    (item.version ?? 1) > (item.versions ?? 1) ||
    ((item.versions ?? 1) > 1 && item.changeVersion === undefined)
  ) {
    return 'Give a version within range and bind version changes when more than one exists';
  }
  if (
    item.kind === 'chart'
      ? item.chart === undefined || item.body !== undefined
      : item.body === undefined || item.chart !== undefined
  ) {
    return 'Give the artifact exactly one chart or body matching its kind';
  }
  const preview =
    item.kind === 'html'
      ? undefined
      : item.chart === undefined
        ? part(context, 'artifact-text', node('p', [item.body ?? '']))
        : plot(context, 'artifact-chart', item.chart);
  if (typeof preview === 'string') return preview;
  const embeddedPreview =
    preview?.component === 'ki-chart'
      ? { ...preview, props: { ...preview.props, compact: true } }
      : preview;
  const dialog = part(
    context,
    'artifact-sheet',
    node('ki-dialog', [], {
      heading: item.title,
      'close-label': item.closeLabel,
      'close-on-backdrop': true,
    }),
  );
  const opener = node('ki-button', [item.openLabel], {
    size: 'sm',
    type: 'button',
    command: 'show-modal',
    commandfor: dialog.id ?? '',
  });
  const tools = (label: string, action: string, glyph: string) => ({
    ...control(label, action, 'quaternary'),
    slots: { '': [label], start: [node('ki-icon', [], { name: glyph })] },
  });
  const artifact = (name: string, preview?: UiSpecNode) => {
    return part(context, name, {
      component: 'ki-artifact',
      props: {
        heading: item.title,
        kind: item.kind,
        ...(item.subtitle !== undefined && { subtitle: item.subtitle }),
        ...(item.kind === 'html' && { srcdoc: item.body ?? '' }),
        'download-label': item.downloadLabel,
        'open-label': item.openLabel,
        'preview-only': true,
        'hide-open': true,
        version: item.version ?? 1,
        versions: item.versions ?? 1,
      },
      slots: {
        ...(preview !== undefined && { preview: [preview] }),
        ...(item.pin !== undefined && {
          'before-download': [tools(item.pin.label, item.pin.action, 'layout-dashboard')],
        }),
        ...(item.dismiss !== undefined && {
          'after-download': [tools(item.dismiss.label, item.dismiss.action, 'x')],
        }),
      },
      action: {
        'ki-download': item.download,
        ...(item.changeVersion !== undefined && { 'ki-version-change': item.changeVersion }),
      },
    });
  };
  const conversation = chat(opener);
  const result = node('div', [artifact('artifact', embeddedPreview)], {
    'data-ki-block-layout': 'pane',
  });
  const pane =
    data.resizable === false
      ? node('div', [conversation, result], { 'data-ki-block-layout': 'workspace-fixed' })
      : part(context, 'split', {
          component: 'ki-split-panel',
          props: { position: 45, 'handle-label': data.resizeLabel },
          slots: { start: [conversation], end: [result] },
        });
  const sheetPreview =
    embeddedPreview === undefined
      ? undefined
      : part(context, 'sheet-preview', clonePlain(embeddedPreview));
  return shell(context, data.title, 'agent-workspace', [
    heading,
    pane,
    part(
      context,
      'artifact-status',
      node('p', [item.announcement ?? item.title], {
        role: 'status',
        'data-ki-block-layout': 'visually-hidden',
      }),
    ),
    {
      ...dialog,
      slots: {
        '': [artifact('sheet-artifact', sheetPreview)],
        footer: [
          node('ki-button', [item.closeLabel], {
            size: 'sm',
            type: 'button',
            command: 'close',
            commandfor: dialog.id ?? '',
          }),
        ],
      },
    },
  ]);
});
