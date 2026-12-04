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
  rootId,
  shell,
  text,
} from './definition.js';
import { chartSlot, plot } from './measurements.js';
import { header, intent, part, prompt, promptSlot } from './page-parts.js';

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
        }),
      )
      .check(z.maxLength(16)),
  }),
  prompt: promptSlot,
  artifact: z.strictObject({
    kind: z.enum(['chart', 'text']),
    title: text,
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
});

export const agentWorkspaceInfo = {
  description: 'Conversation and follow-up composer beside a versioned artifact.',
  whenToUse: 'Show work an agent produced alongside the conversation.',
  whenNotToUse: 'Use chat-welcome for a new conversation or conversation alone for short replies.',
  rules:
    'Give an artifact either a closed chart or a text body. A compact surface opens it in a dialog. Actions go to the host.',
  tags: [
    'main',
    'section',
    'div',
    'p',
    'ki-page-header',
    'ki-split-panel',
    'ki-conversation',
    'ki-message',
    'ki-prompt-input',
    'ki-artifact',
    'ki-chart',
    'ki-dialog',
    'ki-button',
  ],
  icons: [],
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
    return 'Give the artifact exactly one chart or text body matching its kind';
  }
  const preview =
    item.chart === undefined
      ? part(context, 'artifact-text', node('p', [item.body ?? '']))
      : plot(context, 'artifact-chart', item.chart);
  if (typeof preview === 'string') return preview;
  const dialog = part(
    context,
    'artifact-sheet',
    node('ki-dialog', [], {
      heading: item.title,
      'close-label': item.closeLabel,
      'close-on-backdrop': true,
    }),
  );
  function openArtifact() {
    return node('ki-button', [item.openLabel], {
      size: 'sm',
      type: 'button',
      command: 'show-modal',
      commandfor: dialog.id ?? '',
    });
  }
  function artifact(name: string, preview: UiSpecNode) {
    return part(context, name, {
      component: 'ki-artifact',
      props: {
        heading: item.title,
        kind: item.kind,
        'download-label': item.downloadLabel,
        'open-label': item.openLabel,
        'preview-only': true,
        ...(name === 'sheet-artifact' && { 'hide-open': true }),
        version: item.version ?? 1,
        versions: item.versions ?? 1,
      },
      slots: { preview: [preview] },
      action: {
        'ki-download': item.download,
        ...(item.changeVersion !== undefined && { 'ki-version-change': item.changeVersion }),
      },
    });
  }
  const tools: UiSpecNode[] = [];
  if (item.pin !== undefined) tools.push(control(item.pin.label, item.pin.action, 'quaternary'));
  if (item.dismiss !== undefined)
    tools.push(control(item.dismiss.label, item.dismiss.action, 'quaternary'));
  const chat = node(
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
              }),
            ),
          ),
          { label: data.conversation.label, 'stick-to-bottom': true },
        ),
      ),
      prompt(context, data.prompt),
      node('div', [openArtifact()], { 'data-ki-block-layout': 'compact-only' }),
      part(
        context,
        'artifact-status',
        node('p', [item.announcement ?? item.title], {
          role: 'status',
          'data-ki-block-layout': 'visually-hidden',
        }),
      ),
    ],
    { 'aria-label': data.conversation.label, 'data-ki-block-layout': 'pane' },
  );
  const result = node(
    'div',
    [
      artifact('artifact', preview),
      ...(tools.length !== 0 ? [node('div', tools, { 'data-ki-block-layout': 'bar' })] : []),
    ],
    { 'data-ki-block-layout': 'pane' },
  );
  const pane =
    data.resizable === false
      ? node('div', [chat, result], { 'data-ki-block-layout': 'workspace-fixed' })
      : part(context, 'split', {
          component: 'ki-split-panel',
          props: { position: 45, 'handle-label': data.resizeLabel },
          slots: { start: [chat], end: [result] },
        });
  const sheetPreview = clonePlain(preview);
  return shell(context, data.title, 'agent-workspace', [
    header(context, data.title),
    pane,
    {
      ...dialog,
      slots: {
        '': [artifact('sheet-artifact', part(context, 'sheet-preview', sheetPreview))],
        footer: [
          ...clonePlain(tools),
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
