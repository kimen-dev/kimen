import '#kimen-glyph/chevron-down';
import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';
import '#kimen-glyph/chevron-up';

import {
  carouselPositionText,
  carouselSlideSize,
  carouselView,
  carouselWantsRotation,
  leadingLimit,
  movementTarget,
  normalizeIndex,
  rotationInterval,
  wholeStep,
} from '#kimen-shared/ki-carousel-position';
import {
  Children,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement } from 'react';
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { passiveAccessibility } from './ai-passive-focus.js';
import { CarouselControl } from './carousel-control.js';
import { carouselItem, CarouselItemContext } from './carousel-item-context.js';
import { announceFeedback } from './feedback-announcement.js';
import type { KiCarouselItemProps } from './generated/ki-carousel-item.js';
import { resolveKiCarouselProps } from './generated/ki-carousel.js';
import type { KiCarouselProps } from './generated/ki-carousel.js';
import { NavigationName } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme } from './theme-context.js';

export type { CarouselSlideChangeDetail, KiCarouselProps } from './generated/ki-carousel.js';

type Source = 'host' | 'control' | 'scroll' | 'automatic';

export function KiCarousel(props: KiCarouselProps) {
  const {
    autoplay,
    carouselRef,
    carouselRoleDescription,
    children,
    current,
    label,
    layout,
    loop,
    navigation,
    nextLabel,
    onKiSlideChange,
    pagination,
    pauseLabel,
    playLabel,
    positionLabel,
    previousLabel,
    provided,
    slideLabel,
    slideRoleDescription,
    slidesPerMove,
    slidesPerView,
  } = resolveKiCarouselProps(props);
  const { direction, reducedMotion, tokens } = useComponentTheme('ki-carousel', 'ki-carousel-item');
  const { height: windowHeight } = useWindowDimensions();
  const zero = tokens['ki-layout-spacing-zero'];
  const [width, setWidth] = useState(zero);
  const [pageHeights, setPageHeights] = useState<ReadonlyMap<string, number>>(() => new Map());
  const [screenReader, setScreenReader] = useState<boolean | null>(null);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const viewport = useRef<ComponentRef<typeof ScrollView>>(null);
  const dragging = useRef(false);
  const items = Children.toArray(children).filter(
    (child): child is ReactElement<KiCarouselItemProps> =>
      isValidElement(child) &&
      typeof child.type === 'function' &&
      Object.hasOwn(child.type, carouselItem),
  );
  const count = items.length;
  const view = carouselView(layout, slidesPerView, count);
  const limit = leadingLimit(count, view);
  const authored = provided.current ? current : undefined;
  const [state, setState] = useState(() => ({
    authored,
    index: normalizeIndex(current, limit),
    source: 'host',
  }));
  const index = normalizeIndex(state.authored === authored ? state.index : current, limit);
  if (state.authored !== authored || state.index !== index)
    setState({ authored, index, source: 'host' });

  const text = carouselPositionText(slideLabel, index, count);
  const interval = rotationInterval(autoplay);
  const canRotate = interval > 0 && limit > 1;
  const wantsRotation = carouselWantsRotation(canRotate, stopped, loop, index, limit);
  const allowed = !reducedMotion && screenReader === false;
  const rotating = wantsRotation && allowed && !hovered;
  const vertical = layout === 'full-screen';
  const height = Math.min(windowHeight, tokens['ki-carousel-full-screen-block-size']);
  const gap = tokens['ki-carousel-gap'];
  const itemWidth = Math.max(zero, (width - (view - 1) * gap) / view);
  const pitch = itemWidth + gap;
  let block = zero;
  const offsets = items.slice(0, limit).map((item, offset) => {
    if (!vertical) return offset * pitch;
    const start = block;
    block += pageHeights.get(String(item.key)) ?? height;
    return start;
  });
  const offset = offsets[index - 1] ?? zero;
  const androidRTL = !vertical && direction === 'rtl' && Platform.OS === 'android';
  const inlineOffset = androidRTL ? (offsets.at(-1) ?? zero) - offset : offset;
  const viewportGeometry = useRef({ width, vertical, offset: inlineOffset });
  const last = useRef(index);
  const nextRequest = useRef<{
    select: (target: number, source: Source) => void;
    move: (step: number, source: Source) => void;
  } | null>(null);
  useInsertionEffect(() => {
    function select(target: number, source: Source) {
      if (!count) return;
      setState((prior) => {
        const selected = normalizeIndex(target, limit);
        return selected === prior.index ? prior : { authored, index: selected, source };
      });
    }
    function move(step: number, source: Source) {
      if (!count) return;
      setState((prior) => {
        const selected = movementTarget(prior.index, step * wholeStep(slidesPerMove), limit, loop);
        return selected === prior.index ? prior : { authored, index: selected, source };
      });
    }
    nextRequest.current = { select, move };
    return () => {
      nextRequest.current = null;
    };
  });
  useImperativeHandle(
    carouselRef,
    () => ({
      goTo: (target: number) =>
        Promise.resolve().then(() => {
          nextRequest.current?.select(target, 'control');
        }),
      next: () =>
        Promise.resolve().then(() => {
          nextRequest.current?.move(1, 'control');
        }),
      previous: () =>
        Promise.resolve().then(() => {
          nextRequest.current?.move(-1, 'control');
        }),
    }),
    [],
  );

  useLayoutEffect(() => {
    const old = viewportGeometry.current;
    viewportGeometry.current = { width, vertical, offset: inlineOffset };
    const geometryChanged = old.width !== width || old.vertical !== vertical;
    if (!width || (state.source === 'scroll' && !geometryChanged && index !== last.current)) return;
    if (!geometryChanged && old.offset === inlineOffset && index === last.current) return;
    viewport.current?.scrollTo({
      x: vertical ? zero : inlineOffset,
      y: vertical ? offset : zero,
      animated: !reducedMotion && state.source !== 'host' && last.current !== index,
    });
  }, [width, offset, inlineOffset, vertical, index, reducedMotion, state.source, zero]);

  useLayoutEffect(() => {
    const changed = index !== last.current;
    last.current = index;
    if (!changed || state.source === 'host') return;
    onKiSlideChange?.({ index });
    if (state.source !== 'automatic') announceFeedback(text, false);
  }, [index, onKiSlideChange, state.source, text]);

  useEffect(() => {
    let mounted = true;
    let notified = false;
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', (enabled) => {
      notified = true;
      setScreenReader(enabled);
    });
    void AccessibilityInfo.isScreenReaderEnabled().then(
      (enabled) => {
        if (mounted && !notified) setScreenReader(enabled);
      },
      () => {
        if (mounted && !notified) setScreenReader(false);
      },
    );
    return () => {
      mounted = false;
      listener.remove();
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = setTimeout(() => nextRequest.current?.move(1, 'automatic'), interval);
    return () => {
      clearTimeout(timer);
    };
  }, [index, interval, rotating]);

  function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (!dragging.current) return;
    dragging.current = false;
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const scrolled = vertical
      ? contentOffset.y
      : androidRTL
        ? contentSize.width - layoutMeasurement.width - contentOffset.x
        : contentOffset.x;
    const nearest = offsets.reduce(
      (candidate, start, order) =>
        Math.abs(start - scrolled) < Math.abs((offsets[candidate] ?? zero) - scrolled)
          ? order
          : candidate,
      0,
    );
    nextRequest.current?.select(nearest + 1, 'scroll');
  }

  const pause = () => {
    if (canRotate) setStopped(true);
  };
  const previewLayout = layout !== 'single' && !vertical;
  const controls = {
    previous: vertical ? 'chevron-up' : direction === 'rtl' ? 'chevron-right' : 'chevron-left',
    next: vertical ? 'chevron-down' : direction === 'rtl' ? 'chevron-left' : 'chevron-right',
  };
  return (
    <View
      onPointerEnter={({ nativeEvent }) => {
        if (nativeEvent.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
      style={{ direction, flexShrink: 1, alignSelf: 'stretch', gap }}
    >
      <NavigationName label={label} role="group" hint={carouselRoleDescription} />
      {canRotate && (
        <CarouselControl
          label={wantsRotation && allowed ? pauseLabel : playLabel}
          disabled={!allowed}
          pause={pause}
          onActivate={(shown) => {
            const stop = shown === pauseLabel;
            setStopped(stop);
            if (!stop && !loop && index === limit) nextRequest.current?.select(1, 'control');
          }}
        />
      )}
      <ScrollView
        ref={viewport}
        testID="kimen-carousel-viewport"
        horizontal={!vertical}
        pagingEnabled
        snapToOffsets={width > 0 && offsets.length > 1 ? offsets : undefined}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scrollEnabled={limit > 1}
        onLayout={({ nativeEvent }) => {
          setWidth(nativeEvent.layout.width);
        }}
        onScrollBeginDrag={() => {
          dragging.current = true;
          pause();
        }}
        onMomentumScrollEnd={settle}
        style={{
          direction,
          height: vertical ? height : undefined,
          borderRadius: tokens[vertical ? 'ki-carousel-full-screen-radius' : 'ki-carousel-radius'],
        }}
        contentContainerStyle={{ direction, gap: vertical ? zero : gap }}
      >
        {items.map((item, order) => {
          const position = order + 1;
          const visible = position >= index && position < index + view;
          const key = String(item.key);
          const finalMulti = layout === 'multi-browse' && position === count;
          const neighbors = finalMulti
            ? items.slice(Math.max(0, order - 2), order)
            : items.slice(order + 1, order + (layout === 'multi-browse' ? 3 : 2));
          const previews =
            previewLayout &&
            neighbors.map((neighbor, neighborOrder) => {
              const neighborPosition = finalMulti
                ? position - neighbors.length + neighborOrder
                : position + neighborOrder + 1;
              const size = carouselSlideSize(layout, neighborPosition, position, count);
              return (
                <View
                  key={neighbor.key}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={{
                    flex: size === 'medium' ? 2 : 1,
                    backgroundColor: tokens['ki-carousel-item-bg'],
                    borderRadius: tokens['ki-carousel-radius'],
                    overflow: 'hidden',
                  }}
                >
                  <OverlayContent style={{ color: tokens['ki-carousel-item-fg'] }}>
                    {neighbor.props.preview}
                  </OverlayContent>
                </View>
              );
            });
          return (
            <View
              key={key}
              onLayout={
                vertical
                  ? ({ nativeEvent }) => {
                      const next = nativeEvent.layout.height;
                      setPageHeights((previous) =>
                        previous.get(key) === next ? previous : new Map(previous).set(key, next),
                      );
                    }
                  : undefined
              }
              style={{
                width: width ? itemWidth : undefined,
                minHeight: vertical ? height : undefined,
                flexDirection: previewLayout ? 'row' : 'column',
                gap: previewLayout ? gap : undefined,
              }}
            >
              {finalMulti && previews}
              <View style={{ flex: previewLayout ? 4 : undefined, flexGrow: 1 }}>
                <CarouselItemContext.Provider
                  value={{
                    name: carouselPositionText(slideLabel, position, count),
                    description: slideRoleDescription,
                    fullScreen: vertical,
                    visible,
                  }}
                >
                  {item}
                </CarouselItemContext.Provider>
              </View>
              {!finalMulti && previews}
            </View>
          );
        })}
      </ScrollView>
      {count > 1 && (pagination || navigation) && (
        <View
          style={{
            direction,
            flexDirection: 'row',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: tokens['ki-carousel-control-gap'],
          }}
        >
          {navigation && (
            <CarouselControl
              label={previousLabel}
              glyph={controls.previous}
              disabled={limit === 1 || (!loop && index === 1)}
              pause={pause}
              onActivate={() => nextRequest.current?.move(-1, 'control')}
            />
          )}
          {pagination && (
            <Text
              {...passiveAccessibility()}
              accessibilityLabel={`${positionLabel}, ${text}`}
              style={{
                color: tokens['ki-text-high-em'],
                fontSize: tokens['ki-typography-size-body'],
              }}
            >
              {text}
            </Text>
          )}
          {navigation && (
            <CarouselControl
              label={nextLabel}
              glyph={controls.next}
              disabled={limit === 1 || (!loop && index === limit)}
              pause={pause}
              onActivate={() => nextRequest.current?.move(1, 'control')}
            />
          )}
        </View>
      )}
    </View>
  );
}
