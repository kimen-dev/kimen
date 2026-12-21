// @native:ki-select
// @spec:005-ki-select
// @native:ki-combobox
// @spec:095-ki-combobox
// @native:ki-search
// @spec:099-ki-search
// @native:ki-segmented-control
// @spec:082-ki-segmented-control
// @native:ki-slider
// @spec:102-ki-slider

import { expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiCombobox } from '@kimen/react-native/ki-combobox';
import { KiOption } from '@kimen/react-native/ki-option';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiSearchSuggestion } from '@kimen/react-native/ki-search-suggestion';
import { KiSegment } from '@kimen/react-native/ki-segment';
import { KiSegmentedControl } from '@kimen/react-native/ki-segmented-control';
import { KiSlider } from '@kimen/react-native/ki-slider';
import { KiSelect } from '@kimen/react-native/ki-select';
import type { NativeTokens } from '@kimen/react-native/theme';
import { formContrast, formFillContrast } from '../src/form-contrast.js';
import { hosts, paint, renderThemed, styles, themed } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

const touch = {
  currentTarget: 1,
  persist() {
    return undefined;
  },
  nativeEvent: { pageX: 1, pageY: 1 },
};

it.each(themeProfiles)(
  '[005 S29] [095 S14] [099 S19] [082 S8] [102 S7] [102 S16] state boundaries and pressed fills in $name $scheme contrast=$increasedContrast',
  async (profile) => {
    const { name } = profile;
    const groups = themeGroups(
      name,
      'ki-combobox',
      'ki-search',
      'ki-segmented-control',
      'ki-select',
      'ki-slider',
    );
    const select = themeSelector(name);
    const theme = () => select(profile);
    const tokens = Object.assign(
      {},
      theme().tokens,
      ...groups.map((group) => group.select(profile)),
    ) as NativeTokens;
    const settings = { theme, groups };
    const page = tokens['ki-surface-s0'];
    const panel = tokens['ki-select-listbox-bg'];
    const view = await renderThemed(
      <KiSelect label="Region" value="eu">
        <KiOption value="eu">Europe</KiOption>
        <KiOption value="jp">Japan</KiOption>
      </KiSelect>,
      settings,
    );
    const trigger = screen.getByRole('combobox');
    const idle = String(styles(trigger).backgroundColor);
    await fireEvent(trigger, 'responderGrant', touch);
    const triggerRatio = formFillContrast(String(styles(trigger).backgroundColor), idle, page);
    await fireEvent(trigger, 'responderTerminate', touch);
    await fireEvent.press(trigger);
    const selected = screen.getByRole('option', { name: 'Europe' });
    const row = screen.getByRole('option', { name: 'Japan' });
    const boundary = String(styles(selected).borderStartColor);
    const selectedFill = String(styles(selected).backgroundColor);
    const rest = String(styles(row).backgroundColor);
    await fireEvent(row, 'responderGrant', touch);
    const pressed = String(styles(row).backgroundColor);
    await fireEvent(selected, 'responderGrant', touch);
    const activePressed = String(styles(selected).backgroundColor);
    const activeRatio = Math.min(
      formContrast(boundary, panel, page),
      ...[selectedFill, activePressed, rest, pressed].map((fill) =>
        formContrast(boundary, fill, panel),
      ),
    );
    const pressedRatio = formFillContrast(pressed, rest, panel);
    const [selectedMark] = selected.queryAll(
      (node) => typeof paint(node.props.stroke) === 'number',
    );
    const mark = paint(selectedMark?.props.stroke);
    if (typeof mark !== 'number') throw new Error('Missing selected option mark');
    const markColor = `#${(mark >>> 0).toString(16).padStart(8, '0').slice(2)}`;
    const selectMark = Math.min(
      ...[selectedFill, activePressed].map((surface) => formContrast(markColor, surface, panel)),
    );
    await view.rerender(
      themed(
        <KiSegmentedControl label="Mode">
          <KiSegment value="one">One</KiSegment>
          <KiSegment value="two">Two</KiSegment>
        </KiSegmentedControl>,
        settings,
      ),
    );
    const selectedSegment = screen.getByRole('radio', { name: 'One' });
    const unselected = screen.getByRole('radio', { name: 'Two' });
    if (!selectedSegment.parent) throw new Error('Missing segment track');
    const segmentTrack = String(styles(selectedSegment.parent).backgroundColor);
    const segmentRest = String(styles(unselected).backgroundColor);
    const innerSegment = () =>
      selectedSegment
        .queryAll((node) => node.props.pointerEvents === 'none')
        .map(styles)
        .find((style) => Number(style.borderWidth) > 0);
    const selectionContrast = () => {
      const { backgroundColor, borderColor, borderWidth } = styles(selectedSegment);
      const fill = String(backgroundColor);
      const fillRatio = formFillContrast(fill, segmentTrack, page);
      const edgeRatio =
        Number(borderWidth) > 0 ? formContrast(String(borderColor), segmentTrack, page) : 0;
      const inside = innerSegment();
      const insideRatio = formContrast(
        String(inside?.borderColor ?? borderColor),
        fill,
        segmentTrack,
      );
      return Math.max(fillRatio, Math.min(edgeRatio, insideRatio));
    };
    const selectionRest = selectionContrast();
    if (!profile.increasedContrast) expect(innerSegment()).toBeUndefined();
    await fireEvent(unselected, 'responderGrant', touch);
    await fireEvent(selectedSegment, 'responderGrant', touch);
    const segmentPressed = String(styles(unselected).backgroundColor);
    const segmentRatio = formFillContrast(segmentPressed, segmentRest, segmentTrack);
    const segmentMark = Math.min(selectionRest, selectionContrast());
    if (!profile.increasedContrast) expect(innerSegment()).toBeUndefined();
    await view.rerender(
      themed(
        <KiCombobox label="City" value="eu">
          <KiOption value="eu">Europe</KiOption>
        </KiCombobox>,
        settings,
      ),
    );
    await fireEvent(screen.getByRole('combobox'), 'focus');
    const comboRow = screen.getByRole('option', { name: 'Europe' });
    const comboRest = String(styles(comboRow).backgroundColor);
    await fireEvent(comboRow, 'responderGrant', touch);
    const comboPanel = tokens['ki-combobox-listbox-bg'];
    const comboRatio = formFillContrast(
      String(styles(comboRow).backgroundColor),
      comboRest,
      comboPanel,
    );
    await view.rerender(
      themed(
        <KiSearch open mode="fullscreen">
          <KiSearchSuggestion value="new">New result</KiSearchSuggestion>
        </KiSearch>,
        settings,
      ),
    );
    const back = screen.getByRole('button', { name: 'Back' });
    await fireEvent(back, 'responderGrant', touch);
    const searchRatio = formFillContrast(
      String(styles(back).backgroundColor),
      tokens['ki-surface-transparent'],
      tokens['ki-search-bar-bg'],
    );
    const suggestion = screen.getByRole('option', { name: 'New result' });
    await fireEvent(suggestion, 'responderGrant', touch);
    const suggestionRatio = formFillContrast(
      String(styles(suggestion).backgroundColor),
      tokens['ki-surface-transparent'],
      tokens['ki-search-modal-bg'],
    );
    await view.rerender(themed(<KiSlider value={30} />, settings));
    const rail = hosts('View')
      .map(styles)
      .find(
        (style) => style.backgroundColor === tokens['ki-slider-track-bg'] && style.width === '100%',
      );
    expect(rail).toBeDefined();
    const railEdge = rail?.borderColor;
    const railRatio = Math.min(
      ...[
        page,
        tokens['ki-surface-s1'],
        tokens['ki-surface-s2'],
        tokens['ki-surface-raised'],
        ...(railEdge ? [tokens['ki-slider-track-bg']] : []),
      ].map((surface) => formContrast(String(railEdge ?? rail?.backgroundColor), surface, page)),
    );

    const pairs = [
      ['ki-select selected option boundary/fill', activeRatio, 3],
      ['ki-select selection mark/fill', selectMark, 3],
      ['ki-segmented-control selection boundary/fill', segmentMark, 3],
      ['ki-slider rail boundary/surrounding surface', railRatio, 3],
      ['ki-select option pressed/rest fill', pressedRatio, 1.005],
      ['ki-select trigger pressed/rest fill', triggerRatio, 1.005],
      ['ki-combobox option pressed/rest fill', comboRatio, 1.005],
      ['ki-segmented-control segment pressed/rest fill', segmentRatio, 1.005],
      ['ki-search back pressed/rest fill', searchRatio, 1.005],
      ['ki-search suggestion pressed/rest fill', suggestionRatio, 1.005],
    ] as const;
    expect(pairs.filter(([, ratio, minimum]) => ratio < minimum)).toEqual([]);
  },
);
