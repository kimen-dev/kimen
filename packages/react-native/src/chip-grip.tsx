import '#kimen-glyph/grip-vertical';
import { use, useLayoutEffect, useRef, useState } from 'react';
import { PanResponder, Pressable, View } from 'react-native';

import { ChipGroupItemContext } from './chip-group-context.js';
import type { ChipGripProps } from './chip-group-context.js';
import { DecorativeGlyph } from './decorative-glyph.js';
import { FormFocusRing } from './form-focus-ring.js';
import { useComponentTheme } from './theme-context.js';

export function ChipGrip({
  label,
  reorderLabel,
  reorderHelp,
  actionRef,
  onPressedChange,
}: ChipGripProps) {
  const { tokens } = useComponentTheme('ki-chip');
  const group = use(ChipGroupItemContext);
  const reorder = group?.reorder;
  const target = tokens['ki-control-size-touch'];
  const radius = tokens['ki-chip-radius'];
  const [focused, setFocused] = useState(false);
  const drag = useRef({ reorder, label });
  useLayoutEffect(() => {
    drag.current = { reorder, label };
  }, [reorder, label]);
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, { dx, dy, numberActiveTouches }) =>
        numberActiveTouches === 1 && Math.abs(dx) + Math.abs(dy) >= tokens['ki-layout-spacing-xs'],
      onPanResponderGrant: () => drag.current.reorder?.start(),
      onPanResponderMove: (_, { moveX, moveY }) => drag.current.reorder?.update(moveX, moveY),
      onPanResponderRelease: ({ nativeEvent: { pageX, pageY } }) =>
        drag.current.reorder?.drop(pageX, pageY, drag.current.label),
      onPanResponderTerminate: () => drag.current.reorder?.cancel(),
    }),
  );
  if (!group || !reorder) return null;

  const { moveEarlierLabel, moveLaterLabel } = group;
  const actions = [
    ...(moveEarlierLabel ? [{ name: 'previous', label: moveEarlierLabel }] : []),
    ...(moveLaterLabel ? [{ name: 'next', label: moveLaterLabel }] : []),
  ];
  const pick = () => {
    reorder.pick(label);
  };
  return (
    <View collapsable={false} {...responder.panHandlers}>
      <Pressable
        ref={actionRef}
        accessibilityRole="button"
        accessibilityLabel={`${reorderLabel} ${label}`}
        accessibilityHint={reorderHelp}
        accessibilityActions={actions}
        accessibilityState={{ selected: reorder.picked }}
        onPress={pick}
        onPressIn={() => {
          onPressedChange(true);
        }}
        onPressOut={() => {
          onPressedChange(false);
        }}
        onAccessibilityTap={pick}
        onAccessibilityAction={({ nativeEvent: { actionName } }) => {
          if (actionName === 'next' || actionName === 'previous') group.move(actionName, label);
        }}
        onFocus={() => {
          setFocused(true);
        }}
        onBlur={() => {
          setFocused(false);
        }}
        style={{
          minWidth: target,
          minHeight: target,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radius,
        }}
      >
        <View
          style={{
            backgroundColor: reorder.picked ? tokens['ki-chip-selected-bg'] : undefined,
            borderRadius: radius,
            padding: tokens['ki-chip-grip-inset'],
          }}
        >
          <DecorativeGlyph
            name="grip-vertical"
            size={tokens['ki-chip-icon-size']}
            ink={tokens[reorder.picked ? 'ki-chip-selected-fg' : 'ki-chip-fg']}
            strokeWidth={tokens['ki-control-border-width']}
          />
        </View>
        {focused && <FormFocusRing tokens={tokens} radius={radius} />}
      </Pressable>
    </View>
  );
}
