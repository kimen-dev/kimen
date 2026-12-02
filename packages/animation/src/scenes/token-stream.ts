import { captureTextLayout } from '../engine/text-layout.js';
import { codeTextFormats } from '../contracts/scene-definition.js';
import type { SceneRule } from '../contracts/scene-definition.js';
import type { SceneDefinition } from '../engine/stage.js';

interface Candidate {
  readonly token: string;
  readonly p: string;
}

interface TokenStreamData {
  readonly prompt: string;
  readonly picked: readonly [string, string];
  readonly first: readonly Candidate[];
  readonly second: readonly Candidate[];
  readonly title: string;
  readonly note?: string;
}

const text = { kind: 'text', max: 60, nonblank: true, required: true } as const;
const token = { kind: 'text', min: 1, max: 60, required: true } as const;

function candidates(prefix: 'a' | 'b') {
  return {
    kind: 'list',
    min: 2,
    max: 6,
    required: true,
    item: {
      kind: 'object',
      fields: {
        token: { ...token, target: { pattern: `${prefix}l{i}`, slot: 'text' } },
        p: {
          ...text,
          pattern: codeTextFormats.percentage,
          target: { pattern: `${prefix}v{i}`, slot: 'text' },
        },
      },
    },
  } as const;
}

function rules(list: 'first' | 'second', index: number): readonly SceneRule[] {
  return [
    {
      kind: 'candidate-pick',
      path: 'picked',
      source: list,
      field: 'token',
      index,
      code: 'candidate-pick',
      message: `must occur in the ${list} candidate list`,
    },
    {
      kind: 'row-unique',
      path: list,
      source: list,
      field: 'token',
      code: 'duplicate-token',
      message: 'must be unique in the candidate list',
    },
    {
      kind: 'percentage-total',
      path: list,
      source: list,
      field: 'p',
      code: 'probability-total',
      message: 'must total at most 100%',
    },
  ];
}

const probability = (value: string) => Number(value.slice(0, -1));
const visibleToken = (value: string) => (value.trim() ? value : value.replace(/\s/gu, '␣'));

export const definition: SceneDefinition<TokenStreamData> = {
  descriptor: {
    id: 'token-stream',
    name: 'Token by token',
    family: 'code-and-ai',
    question: 'How does a model write?',
    use: 'To show two rounds of candidate probabilities and the picks appended to a prompt.',
    avoid: 'For an entire tool-assisted turn (agent-loop) or a definition (term).',
    fields: {
      prompt: { ...text, target: { pattern: 'pr', slot: 'text' } },
      picked: { kind: 'list', min: 2, max: 2, required: true, item: token },
      first: candidates('a'),
      second: candidates('b'),
      title: { ...text, target: { pattern: 'nh', slot: 'text' } },
      note: { kind: 'text', max: 60, target: { pattern: 'note', slot: 'text' } },
    },
    rules: [...rules('first', 0), ...rules('second', 1)],
    parts: [
      ...['pr', 'w1', 'w2', 'nh', 'note'].map((pattern) => ({ pattern })),
      ...['al{i}', 'ab{i}', 'av{i}'].map((pattern) => ({ pattern, list: 'first' })),
      ...['bl{i}', 'bb{i}', 'bv{i}'].map((pattern) => ({ pattern, list: 'second' })),
    ],
    schedule: {
      profile: {
        duration: 8.6,
        steps: [
          [0, 'The model does not write sentences: it picks the next token.'],
          [1.8, 'It works out the probability of each candidate...'],
          [3.8, '...picks one and adds it to the text.'],
          [5.6, 'And repeats with the new text.'],
        ],
      },
    },
  },
  build(stage, data) {
    const phrase = [data.prompt, ...data.picked];
    const rtl = stage.direction === 'rtl';
    const phraseStyle = {
      family: 'display',
      size: 34,
      weight: 500,
      anchor: rtl ? 'end' : 'start',
      preserveSpace: true,
      hidden: true,
    } as const;
    const nativeWidths = phrase.map((text) =>
      stage.textWidth(text, { ...phraseStyle, width: 2400 }),
    );
    const total = nativeWidths.reduce((sum, width) => sum + width, 0);
    const available = 540;
    const reserved = 24;
    let x = rtl ? 580 : 60;
    const places = phrase.map((text, index) => {
      const id = index === 0 ? 'pr' : `w${String(index)}`;
      const natural = nativeWidths[index] ?? 0;
      const width =
        total <= available
          ? natural
          : Math.min(
              natural,
              reserved + (natural / total) * (available - reserved * phrase.length),
            );
      const position = x;
      const fit = { ...phraseStyle, width: width + 0.01 };
      stage.text({
        ...fit,
        id,
        x,
        y: 90,
        text,
        ...(captureTextLayout
          ? { sourcePath: index === 0 ? 'data.prompt' : `data.picked[${String(index - 1)}]` }
          : {}),
      });
      x += (rtl ? -1 : 1) * stage.textWidth(text, fit);
      return position;
    });

    stage.text({
      id: 'nh',
      x: 60,
      y: 140,
      width: 490,
      text: data.title,
      size: 13,
      weight: 600,
      ink: 'ink-muted',
      anchor: 'start',
    });
    stage.onHud(() => {
      stage.text({
        id: 'note',
        x: 626,
        y: 348,
        width: 360,
        text: data.note ?? '',
        anchor: 'end',
        size: 12,
        weight: 450,
        ink: 'ink-subtle',
      });
    });
    stage.appear(0.2, 'pr', { rise: 0 });

    const scale = Math.min(
      5.2,
      365 / Math.max(1, ...[...data.first, ...data.second].map(({ p }) => probability(p))),
    );
    const rowText = {
      anchor: 'end',
      family: 'mono',
      size: 16,
      weight: 500,
      width: 110,
      preserveSpace: true,
      hidden: true,
    } as const;
    const chart = (
      prefix: 'a' | 'b',
      list: readonly Candidate[],
      pick: string,
      word: string,
      wordX: number,
    ) => {
      const start = prefix === 'a' ? 1.9 : 5.85;
      const selected = list.findIndex(({ token }) => token === pick);
      const choiceTime = prefix === 'a' ? 3.9 : 7.25;
      const detachTime = choiceTime + 0.2;
      const arrival = prefix === 'a' ? 5 : 8.35;
      const spacing = Math.min(38, 153 / (list.length - 1));
      const all: string[] = [];
      list.forEach(({ token, p }, index) => {
        const suffix = String(index);
        const y = 166 + index * spacing;
        const width = probability(p) * scale;
        const label = `${prefix}l${suffix}`;
        const bar = `${prefix}b${suffix}`;
        const value = `${prefix}v${suffix}`;
        const text = visibleToken(token);
        stage.text({ ...rowText, id: label, x: 150, y: y + 6, text });
        stage.rect({
          id: bar,
          x: 166,
          y: y - 10,
          width: 0,
          height: 22,
          radius: 4,
          hidden: true,
        });
        stage.text({
          id: value,
          x: 174 + width,
          y: y + 6,
          width: 610 - (174 + width),
          text: p,
          size: 14,
          weight: 600,
          ink: 'ink-muted',
          anchor: 'start',
          hidden: true,
        });
        stage.appear(start, label, { rise: 0 });
        const stagger = index * (prefix === 'a' ? 0.12 : 0.065);
        stage.appear(start + 0.1 + stagger, bar, { duration: 0, rise: 0 });
        stage.morph(start + 0.1 + stagger, bar, { width }, { duration: 0.7 });
        stage.appear(start + 0.6 + stagger, value, { duration: 0.4, rise: 0 });

        if (index === selected) {
          stage.highlight(choiceTime, [bar, label], { duration: 0.25 });
          const takeoff = rtl ? 150 : 150 - stage.textWidth(text, rowText);
          stage.move(0, word, { x: takeoff - wordX, y: y + 6 - 90, duration: 0 });
          stage.resize(0, word, 0.5, { duration: 0 });
          stage.exit(detachTime, label, { duration: 0.15 });
          stage.unhl(detachTime, bar, { duration: 0.15 });
          stage.appear(detachTime, word, { rise: 0, duration: 0.15 });
          stage.highlight(detachTime, word, { duration: 0.1 });
          stage.move(detachTime + 0.1, word, { x: 0, y: 0, duration: arrival - detachTime - 0.1 });
          stage.resize(detachTime + 0.1, word, 1, { duration: arrival - detachTime - 0.1 });
          stage.unhl(arrival + 0.05, word, { duration: 0.15 });
        }
        all.push(label, bar, value);
      });
      return all;
    };
    const first = chart('a', data.first, data.picked[0], 'w1', places[1] ?? 60);
    stage.exit(5.6, first, { duration: 0.25 });
    chart('b', data.second, data.picked[1], 'w2', places[2] ?? 60);
  },
};
