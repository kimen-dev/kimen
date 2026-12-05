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
import { selectNativeTheme as material } from '@kimen/react-native/theme/material3';
import { tokens as mdCombo } from '@kimen/react-native/theme/material3/ki-combobox';
import { tokens as mdSearch } from '@kimen/react-native/theme/material3/ki-search';
import { tokens as mdSegment } from '@kimen/react-native/theme/material3/ki-segmented-control';
import { tokens as mdSelect } from '@kimen/react-native/theme/material3/ki-select';
import { tokens as mdSlider } from '@kimen/react-native/theme/material3/ki-slider';
import { selectNativeTheme as onmars } from '@kimen/react-native/theme/onmars';
import { tokens as combo } from '@kimen/react-native/theme/onmars/ki-combobox';
import { tokens as search } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as segment } from '@kimen/react-native/theme/onmars/ki-segmented-control';
import { tokens as select } from '@kimen/react-native/theme/onmars/ki-select';
import { tokens as slider } from '@kimen/react-native/theme/onmars/ki-slider';
import { formContrast, formFillContrast } from '../src/form-contrast.js';
import { hosts, paint, renderThemed, styles, themed } from './support.js';

const profiles = [onmars, material].flatMap((theme) =>
  (['light', 'dark'] as const).flatMap((scheme) =>
    [false, true].map((increasedContrast) => ({ theme, scheme, increasedContrast })),
  ),
);
const baseGroups = [combo, search, segment, select, slider];
const materialGroups = [mdCombo, mdSearch, mdSegment, mdSelect, mdSlider];

const touch = {
  currentTarget: 1,
  persist() {
    return undefined;
  },
  nativeEvent: { pageX: 1, pageY: 1 },
};

it.each(profiles)(
  '[005 S29] [095 S14] [099 S19] [082 S8] [102 S7] state boundaries and pressed fills in %o',
  async (profile) => {
    const groups = profile.theme === material ? materialGroups : baseGroups;
    const theme = () => profile.theme(profile);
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
    const segmentTrack = tokens['ki-segmented-track-bg'];
    const segmentRest = String(styles(unselected).backgroundColor);
    const innerSegment = () =>
      selectedSegment
        .queryAll((node) => node.props.pointerEvents === 'none')
        .map(styles)
        .find((style) => style.borderColor)?.borderColor;
    const selectedSegmentRest = String(styles(selectedSegment).backgroundColor);
    const innerRest = String(innerSegment());
    await fireEvent(unselected, 'responderGrant', touch);
    await fireEvent(selectedSegment, 'responderGrant', touch);
    const segmentPressed = String(styles(unselected).backgroundColor);
    const selectedSegmentPressed = String(styles(selectedSegment).backgroundColor);
    const segmentEdge = String(styles(selectedSegment).borderColor);
    const segmentRatio = formFillContrast(segmentPressed, segmentRest, segmentTrack);
    const segmentMark = Math.min(
      formContrast(segmentEdge, segmentTrack, page),
      formContrast(innerRest, selectedSegmentRest, segmentTrack),
      formContrast(String(innerSegment()), selectedSegmentPressed, segmentTrack),
    );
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

    expect({
      activeRatio: activeRatio >= 3,
      selectMark: selectMark >= 3,
      segmentMark: segmentMark >= 3,
      railRatio: railRatio >= 3,
      pressedRatio: pressedRatio > 1.005,
      triggerRatio: triggerRatio > 1.005,
      comboRatio: comboRatio > 1.005,
      segmentRatio: segmentRatio > 1.005,
      searchRatio: searchRatio > 1.005,
      suggestionRatio: suggestionRatio > 1.005,
    }).toEqual(
      Object.fromEntries(
        [
          'activeRatio',
          'selectMark',
          'segmentMark',
          'railRatio',
          'pressedRatio',
          'triggerRatio',
          'comboRatio',
          'segmentRatio',
          'searchRatio',
          'suggestionRatio',
        ].map((key) => [key, true]),
      ),
    );
  },
);
