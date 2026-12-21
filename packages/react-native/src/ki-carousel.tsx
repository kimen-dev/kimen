import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';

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
import { AccessibilityInfo, PixelRatio, Platform, ScrollView, Text, View } from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

import { normalizeIndicatorCount } from '#kimen-shared/ki-indicator-position';
import { KiIndicator } from './ki-indicator.js';
import { useLocalizer } from './locale-text.js';
import { passiveAccessibility } from './passive-focus.js';
import { CarouselControl } from './carousel-control.js';
import { carouselItem, CarouselItemContext } from './carousel-item-context.js';
import { announceFeedback } from './feedback-announcement.js';
import type { KiCarouselItemProps } from './generated/ki-carousel-item.js';
import { resolveKiCarouselProps } from './generated/ki-carousel.js';
import type { KiCarouselProps } from './generated/ki-carousel.js';
import { NavigationName } from './navigation-accessibility.js';
import { OverlayContent } from './overlay-content.js';
import { useComponentTheme, useThemeContext } from './theme-context.js';

export type { CarouselSlideChangeDetail, KiCarouselProps } from './generated/ki-carousel.js';

type Source = 'host' | 'control' | 'scroll' | 'automatic';
type MoveSource = 'control' | 'automatic';
type ScrollRequest =
  | { type: 'drag' }
  | { type: 'move'; index: number; source: MoveSource }
  | { type: 'cancelled'; index: number };
type ScrollEnd = 'drag' | 'momentum' | 'offset';

export function KiCarousel(props: KiCarouselProps) {
  const {
    autoplay,
    carouselRef,
    carouselRoleDescription: carouselRoleDescriptionProp,
    children,
    current,
    label,
    layout,
    loop,
    navigation,
    nextLabel: nextLabelProp,
    onKiSlideChange,
    pagination,
    pauseLabel: pauseLabelProp,
    playLabel: playLabelProp,
    positionLabel: positionLabelProp,
    previousLabel: previousLabelProp,
    provided,
    slideLabel: slideLabelProp,
    slideRoleDescription: slideRoleDescriptionProp,
    slidesPerMove,
    slidesPerView,
    testID,
  } = resolveKiCarouselProps(props);
  const { direction, reducedMotion, fontScale, tokens } = useComponentTheme(
    'ki-carousel',
    'ki-carousel-item',
  );
  const zero = tokens['ki-layout-spacing-zero'];
  const hasIndicator = useThemeContext().groups.has('ki-indicator');
  const localized = useLocalizer('ki-carousel');
  const carouselRoleDescription = localized('carouselRoleDescription', carouselRoleDescriptionProp);
  const nextLabel = localized('nextLabel', nextLabelProp);
  const pauseLabel = localized('pauseLabel', pauseLabelProp);
  const playLabel = localized('playLabel', playLabelProp);
  const positionLabel = localized('positionLabel', positionLabelProp);
  const previousLabel = localized('previousLabel', previousLabelProp);
  const slideLabel = localized('slideLabel', slideLabelProp);
  const slideRoleDescription = localized('slideRoleDescription', slideRoleDescriptionProp);
  const [width, setWidth] = useState(zero);
  const [pageHeights, setPageHeights] = useState<{
    geometry: string;
    values: ReadonlyMap<string, number>;
  }>(() => ({ geometry: '', values: new Map() }));
  const [screenReader, setScreenReader] = useState<boolean | null>(null);
  const [stopped, setStopped] = useState(false);
  const [hovered, setHovered] = useState(false);
  const viewport = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolling = useRef<ScrollRequest | null>(null);
  const screenReaderActive = useRef(false);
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
  const indicatorLimit = normalizeIndicatorCount(count);
  const indicatorCapacity =
    hasIndicator && width > zero
      ? Math.max(
          1,
          Math.floor(
            (width - tokens['ki-indicator-dot-current-inline-size']) /
              (tokens['ki-indicator-dot-inline-size'] + tokens['ki-indicator-gap']),
          ) + 1,
        )
      : indicatorLimit;
  const indicatorCount = Math.min(indicatorLimit, indicatorCapacity);
  const indicatorStart = indicatorCount
    ? Math.floor((index - 1) / indicatorCount) * indicatorCount
    : zero;
  const interval = rotationInterval(autoplay);
  const canRotate = interval > 0 && limit > 1;
  const wantsRotation = carouselWantsRotation(canRotate, stopped, loop, index, limit);
  const allowed = !reducedMotion && screenReader === false;
  const rotating = wantsRotation && allowed && !hovered;
  const fullScreen = layout === 'full-screen';
  const gap = tokens['ki-carousel-gap'];
  const itemWidth = Math.max(zero, (width - (view - 1) * gap) / view);
  const pageWidth = width ? itemWidth : tokens['ki-carousel-intrinsic-inline-size'];
  // Match the web layout proportions within a measured page, independent of slide content.
  const multi = layout === 'multi-browse';
  const previewsPerPage = Math.min(count - 1, multi ? 2 : 1);
  const available = Math.max(zero, pageWidth - Math.max(zero, previewsPerPage) * gap);
  const minimum = Math.min(tokens['ki-carousel-preview-min-inline-size'], available / 3);
  const smallWidth = multi
    ? Math.max(minimum, available * 0.13)
    : layout === 'hero'
      ? Math.min(pageWidth * 0.35, Math.max(minimum, pageWidth * 0.18))
      : Math.max(zero, available - pageWidth * 0.8);
  const mediumWidth = multi
    ? Math.max(minimum, available * (previewsPerPage === 2 ? 0.29 : 0.29 / 0.87))
    : smallWidth;
  const largeWidth = Math.max(
    zero,
    available -
      (previewsPerPage > 0 ? mediumWidth : zero) -
      (previewsPerPage > 1 ? smallWidth : zero),
  );
  const heightGeometry = [
    pageWidth,
    largeWidth,
    layout,
    fontScale,
    tokens['ki-typography-size-body'],
    tokens['ki-carousel-item-padding'],
    tokens['ki-carousel-item-min-block-size'],
  ].join('/');
  const height =
    pageHeights.geometry === heightGeometry
      ? pageHeights.values.get(String(items[index - 1]?.key))
      : undefined;
  const pitch = itemWidth + gap;
  const offsets = items.slice(0, limit).map((_, offset) => offset * pitch);
  const androidRTL = direction === 'rtl' && Platform.OS === 'android';
  const logicalOffset = offsets[index - 1] ?? zero;
  const extent = offsets.at(-1) ?? zero;
  const viewportGeometry = useRef({ width, androidRTL, authored, index, logicalOffset, extent });
  const latestTarget = useRef(index);
  const last = useRef(index);
  const nextRequest = useRef<{
    select: (target: number, source: MoveSource) => void;
    move: (step: number, source: MoveSource) => void;
    publish: (index: number, source: Source) => void;
    align: (index: number, animated: boolean) => void;
    cancelRotation: () => void;
  } | null>(null);

  useInsertionEffect(() => {
    function publish(settled: number, source: Source) {
      latestTarget.current = settled;
      setState((prior) => (prior.index === settled ? prior : { authored, index: settled, source }));
    }

    function align(target: number, animated: boolean) {
      const offset = offsets[target - 1] ?? zero;
      viewport.current?.scrollTo({
        x: androidRTL ? extent - offset : offset,
        y: zero,
        animated,
      });
    }

    function select(target: number, source: MoveSource) {
      if (!count || (source === 'automatic' && screenReaderActive.current)) return;
      const selected = normalizeIndex(target, limit);
      const pending = scrolling.current;
      if (selected === latestTarget.current && pending?.type !== 'drag') {
        if (source === 'control' && pending?.type === 'move' && pending.source === 'automatic')
          pending.source = source;
        return;
      }
      latestTarget.current = selected;
      const animate =
        width > zero && viewport.current !== null && !reducedMotion && selected !== index;
      scrolling.current = animate ? { type: 'move', index: selected, source } : null;
      if (width > zero) align(selected, animate);
      if (!animate) publish(selected, source);
    }

    function move(step: number, source: MoveSource) {
      select(
        movementTarget(latestTarget.current, step * wholeStep(slidesPerMove), limit, loop),
        source,
      );
    }

    function cancelRotation() {
      const request = scrolling.current;
      if (request?.type !== 'move' || request.source !== 'automatic') return;
      scrolling.current = { type: 'cancelled', index: request.index };
      latestTarget.current = index;
      align(index, false);
    }

    nextRequest.current = { select, move, publish, align, cancelRotation };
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
    viewportGeometry.current = { width, androidRTL, authored, index, logicalOffset, extent };
    const geometryChanged =
      old.width !== width ||
      old.androidRTL !== androidRTL ||
      old.extent !== extent ||
      (old.index === index && old.logicalOffset !== logicalOffset);
    if (
      !geometryChanged &&
      old.authored === authored &&
      (state.source !== 'host' || old.index === index)
    )
      return;
    // Host and geometry changes align immediately and supersede an in-flight move.
    scrolling.current = null;
    latestTarget.current = index;
    if (width) nextRequest.current?.align(index, false);
  }, [width, androidRTL, authored, logicalOffset, extent, index, state.source]);

  useLayoutEffect(() => {
    const request = scrolling.current;
    if (reducedMotion && request?.type === 'move') {
      scrolling.current = null;
      nextRequest.current?.align(request.index, false);
      nextRequest.current?.publish(request.index, request.source);
    }
  }, [reducedMotion]);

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
    function updateReader(enabled: boolean) {
      screenReaderActive.current = enabled;
      if (enabled) nextRequest.current?.cancelRotation();
      setScreenReader(enabled);
    }
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', (enabled) => {
      notified = true;
      updateReader(enabled);
    });
    void AccessibilityInfo.isScreenReaderEnabled().then(
      (enabled) => {
        if (mounted && !notified) updateReader(enabled);
      },
      () => {
        if (mounted && !notified) updateReader(false);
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

  function settle(event: NativeSyntheticEvent<NativeScrollEvent>, end: ScrollEnd) {
    const request = scrolling.current;
    if (!request || (end === 'offset' && (request.type === 'drag' || Platform.OS !== 'android')))
      return;
    const { contentOffset, contentSize, layoutMeasurement, targetContentOffset, velocity } =
      event.nativeEvent;
    const scrolled = androidRTL
      ? contentSize.width - layoutMeasurement.width - contentOffset.x
      : contentOffset.x;
    const pixel = 1 / PixelRatio.get();
    if (request.type !== 'drag') {
      if (end === 'drag' || Math.abs((offsets[request.index - 1] ?? zero) - scrolled) > pixel)
        return;
      scrolling.current = null;
      // A native animator may still deliver its final offset after the immediate realignment.
      if (request.type === 'cancelled') nextRequest.current?.align(index, false);
      else nextRequest.current?.publish(request.index, request.source);
      return;
    }
    if (end === 'drag') {
      if (Platform.OS !== 'ios') return;
      // Fabric reports RTL contentOffset in logical coordinates and the drag target in physical coordinates.
      const travel = contentSize.width - layoutMeasurement.width;
      const target =
        targetContentOffset &&
        (direction === 'rtl' ? travel - targetContentOffset.x : targetContentOffset.x);
      if (velocity?.x || (target !== undefined && Math.abs(scrolled - target) > pixel)) return;
    }
    scrolling.current = null;
    const nearest = offsets.reduce(
      (candidate, start, order) =>
        Math.abs(start - scrolled) < Math.abs((offsets[candidate] ?? zero) - scrolled)
          ? order
          : candidate,
      0,
    );
    nextRequest.current?.publish(nearest + 1, 'scroll');
  }

  const pause = () => {
    if (canRotate) setStopped(true);
  };
  const previewLayout = layout !== 'single' && !fullScreen && count > 1;
  const controls = {
    previous: direction === 'rtl' ? 'chevron-right' : 'chevron-left',
    next: direction === 'rtl' ? 'chevron-left' : 'chevron-right',
  };
  return (
    <View
      testID={testID}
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
          onActivate={() => {
            setStopped(wantsRotation);
            if (!wantsRotation && !loop && index === limit)
              nextRequest.current?.select(1, 'control');
          }}
        />
      )}
      <ScrollView
        ref={viewport}
        testID="kimen-carousel-viewport"
        horizontal
        pagingEnabled={limit > 1}
        snapToOffsets={width > 0 && offsets.length > 1 ? offsets : undefined}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEnabled={limit > 1}
        onLayout={({ nativeEvent }) => {
          setWidth(nativeEvent.layout.width);
        }}
        onScrollBeginDrag={() => {
          scrolling.current = { type: 'drag' };
          latestTarget.current = index;
          pause();
        }}
        scrollEventThrottle={16}
        onScroll={(event) => {
          settle(event, 'offset');
        }}
        onScrollEndDrag={(event) => {
          settle(event, 'drag');
        }}
        onMomentumScrollEnd={(event) => {
          settle(event, 'momentum');
        }}
        style={{
          direction,
          height,
          flexGrow: 0,
          flexShrink: 0,
          borderRadius:
            tokens[fullScreen ? 'ki-carousel-full-screen-radius' : 'ki-carousel-radius'],
        }}
        contentContainerStyle={{ direction, gap, alignItems: 'flex-start' }}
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
                    width: size === 'medium' ? mediumWidth : smallWidth,
                    flexShrink: 0,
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
              onLayout={({ nativeEvent }) => {
                const next = nativeEvent.layout.height;
                setPageHeights((previous) => {
                  const values =
                    previous.geometry === heightGeometry
                      ? previous.values
                      : new Map<string, number>();
                  return values.get(key) === next
                    ? previous
                    : { geometry: heightGeometry, values: new Map(values).set(key, next) };
                });
              }}
              style={{
                width: pageWidth,
                flexDirection: previewLayout ? 'row' : 'column',
                gap: previewLayout ? gap : undefined,
              }}
            >
              {finalMulti && previews}
              <View
                style={{
                  width: previewLayout && (multi || neighbors.length) ? largeWidth : pageWidth,
                  flexShrink: 0,
                }}
              >
                <CarouselItemContext.Provider
                  value={{
                    name: carouselPositionText(slideLabel, position, count),
                    description: slideRoleDescription,
                    fullScreen,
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
          {pagination && (
            <View
              {...passiveAccessibility()}
              accessibilityLabel={`${positionLabel}, ${text}`}
              style={{
                flexShrink: 1,
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: tokens['ki-carousel-control-gap'],
              }}
            >
              {hasIndicator && (
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                  <KiIndicator
                    label={positionLabel}
                    count={Math.min(indicatorCount, count - indicatorStart)}
                    current={index - indicatorStart}
                  />
                </View>
              )}
              {(!hasIndicator || count > indicatorCount) && (
                <Text
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{
                    color: tokens['ki-text-high-em'],
                    fontSize: tokens['ki-typography-size-body'],
                  }}
                >
                  {text}
                </Text>
              )}
            </View>
          )}
          {navigation && (
            <View
              style={{
                flexDirection: 'row',
                marginStart: 'auto',
                gap: tokens['ki-carousel-control-gap'],
              }}
            >
              <CarouselControl
                label={previousLabel}
                glyph={controls.previous}
                disabled={limit === 1 || (!loop && index === 1)}
                pause={pause}
                onActivate={() => nextRequest.current?.move(-1, 'control')}
              />
              <CarouselControl
                label={nextLabel}
                glyph={controls.next}
                disabled={limit === 1 || (!loop && index === limit)}
                pause={pause}
                onActivate={() => nextRequest.current?.move(1, 'control')}
              />
            </View>
          )}
        </View>
      )}
    </View>
  );
}
