import { getIcon } from '#kimen-shared/icon-registry';
import {
  nonnegativeInteger,
  pageDestination,
  pageItems,
  paginationGap,
  paginationState,
} from '#kimen-shared/ki-pagination-model';
import { offendingScheme } from '#kimen-shared/url-scheme';
import {
  Children,
  Fragment,
  createContext,
  isValidElement,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactElement, ReactNode } from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { AccessibilityRole, AccessibilityState, ViewInstance, ViewProps } from 'react-native';

import '../../elements/icons/chevron-left.js';
import '../../elements/icons/chevron-right.js';
import { isAccessibilitySubtreeHidden } from './accessibility-visibility.js';
import { useAnnouncement } from './activity.js';
import { isAuthoredControl } from './authored-interaction.js';
import { Control } from './control.js';
import { resolveKiPaginationProps } from './generated/ki-pagination.js';
import type { KiPaginationProps } from './generated/ki-pagination.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { GroupedControl, useControlMountNotification } from './grouped-control.js';
import type { ControlPaint } from './grouped-control.js';
import { KiButton } from './ki-button.js';
import { KiIcon } from './ki-icon.js';
import { nativeContent } from './native-content.js';
import { navigateNative } from './navigation.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiPaginationProps } from './generated/ki-pagination.js';

const compactBelow = 480;

type ChildListObserver = new (
  callback: () => void,
) => {
  observe: (host: ViewInstance, options: { childList: true; subtree: true }) => void;
  disconnect: () => void;
};

const currentPagePaint = 'ki-pagination-current' satisfies ControlPaint;

type SlotName = 'previous' | 'children' | 'next';

interface SlotReport {
  readonly slot: SlotName;
  readonly present: boolean;
}

const PaginationSlotPresence = createContext<((present: boolean) => () => void) | null>(null);

/** Reports whether a custom pagination slot is rendering content in this commit. */
export function usePaginationSlotPresence(present: boolean): void {
  const register = use(PaginationSlotPresence);
  useLayoutEffect(() => register?.(present), [present, register]);
}

function slotIsPresent(
  slot: SlotName,
  content: ReactNode,
  reports: ReadonlySet<SlotReport>,
): boolean {
  if (!hasSlot(content)) return false;
  let reported = false;
  for (const report of reports) {
    if (report.slot !== slot) continue;
    if (report.present) return true;
    reported = true;
  }
  return !reported;
}

const nativeLayoutHosts = new Set([
  'RN:View',
  'RN:ScrollView',
  'RN:ScrollContentView',
  'RN:AndroidHorizontalScrollView',
  'RN:AndroidHorizontalScrollContentView',
]);

function nativeSlotContent(node: ViewInstance['childNodes'][number]): boolean {
  if (node.nodeType === 3 || node.nodeName === 'RN:Paragraph')
    return Boolean(node.textContent.trim());
  return (
    !nativeLayoutHosts.has(node.nodeName) || Array.from(node.childNodes).some(nativeSlotContent)
  );
}

function authoredSlotContent(children: ReactNode): boolean | undefined {
  let opaque = false;
  for (const child of Children.toArray(children)) {
    if (typeof child === 'string') {
      if (child.trim()) return true;
      continue;
    }
    if (!isValidElement<ViewProps>(child)) {
      if (typeof child === 'number' || typeof child === 'bigint') return true;
      continue;
    }
    const { type, props } = child;
    if (isAccessibilitySubtreeHidden(props)) continue;
    if (isAuthoredControl(child)) return true;
    if (type !== Fragment && type !== Text && type !== View && type !== ScrollView) {
      opaque = true;
      continue;
    }
    const presence = authoredSlotContent(props.children);
    if (presence) return true;
    if (presence === undefined) opaque = true;
  }
  return opaque ? undefined : false;
}

function PaginationSlotControl({
  children,
  onMountChange,
}: {
  children: ReactElement;
  onMountChange: () => void;
}): ReactElement {
  useControlMountNotification(onMountChange);
  return children;
}

function authoredPagePaint(
  role: AccessibilityRole,
  state: AccessibilityState | undefined,
  disabled: boolean | undefined,
): ControlPaint | undefined {
  return !disabled && role === 'link' && state?.selected ? currentPagePaint : undefined;
}

const templateAuthority = /^https?:\/\/[^/?#]+/iu;

function nativePageHref(template: string | undefined, page: number): string | undefined {
  const normalized = template?.trim();
  const href = pageDestination(normalized, page);
  if (!href || offendingScheme(href) || href.startsWith('//') || href.includes('\\'))
    return undefined;
  if (/^[a-z][a-z0-9+.-]*:/iu.test(href)) {
    const authority = templateAuthority.exec(normalized ?? '')?.[0];
    if (!authority || authority.includes('{page}')) return undefined;
  }
  return href;
}

function PaginationMore({
  shown,
  total,
  statusLabel,
  loadMoreLabel,
  onKiLoadMore,
}: ReturnType<typeof resolveKiPaginationProps>) {
  const { tokens, typography } = useComponentTheme('ki-pagination');
  const visible = nonnegativeInteger(shown);
  const count = nonnegativeInteger(total);
  const complete = visible !== undefined && count !== undefined && visible >= count;
  const status =
    visible !== undefined && count !== undefined
      ? statusLabel
          .replaceAll('{shown}', String(Math.min(visible, count)))
          .replaceAll('{total}', String(count))
      : undefined;
  const previousStatus = useRef(status);
  const [announcement, setAnnouncement] = useState<string | undefined>();
  useEffect(() => {
    if (previousStatus.current === status) return;
    previousStatus.current = status;
    setAnnouncement(status);
  }, [status]);
  useAnnouncement(announcement);
  return (
    <View style={{ alignItems: 'center', gap: tokens['ki-pagination-more-gap'] }}>
      <KiButton disabled={complete} onClick={() => onKiLoadMore?.()}>
        {loadMoreLabel}
      </KiButton>
      {status && (
        <Text style={{ ...typography['caption-2'], color: tokens['ki-pagination-item-fg'] }}>
          {status}
        </Text>
      )}
    </View>
  );
}

/** Requests pages and can route destinations through the native host. */
export function KiPagination(props: KiPaginationProps): ReactElement | null {
  const resolved = resolveKiPaginationProps(props);
  const {
    label,
    children,
    previous,
    next,
    variant,
    hrefTemplate,
    pageLabel,
    compactLabel,
    siblings,
    boundaries,
    previousLabel,
    nextLabel,
    onKiPageChange,
  } = resolved;
  const theme = useComponentTheme('ki-pagination', 'ki-button', 'ki-spinner');
  const context = useThemeContext();
  const inheritedControl = use(GroupedControl);
  const { tokens, typography, direction, boldText } = theme;
  const { width: deviceWidth } = useWindowDimensions();
  const [available, setAvailable] = useState<number>();
  const [committedContent, setCommittedContent] = useState(false);
  const [reports, setReports] = useState<ReadonlySet<SlotReport>>(() => new Set());
  const authoredHost = useRef<ViewInstance>(null);
  const { page, pages } = paginationState(resolved.page, resolved.pages);
  const authored = hasSlot(children) || hasSlot(previous) || hasSlot(next);
  const authoredContent = authoredSlotContent([previous, children, next]);
  const registrars = useMemo(() => {
    function register(slot: SlotName, present: boolean): () => void {
      const report = { slot, present };
      setReports((current) => new Set(current).add(report));
      return () => {
        setReports((current) => {
          const next = new Set(current);
          next.delete(report);
          return next;
        });
      };
    }
    return {
      previous: (present: boolean) => register('previous', present),
      children: (present: boolean) => register('children', present),
      next: (present: boolean) => register('next', present),
    };
  }, []);
  const slots = [
    ['previous', previous],
    ['children', children],
    ['next', next],
  ] as const;
  const readSlot = useCallback(() => {
    setCommittedContent(Array.from(authoredHost.current?.childNodes ?? []).some(nativeSlotContent));
  }, []);
  useLayoutEffect(readSlot);
  const readAfterControlCommit = useCallback(() => {
    // Child layout cleanups run before Fabric finishes removing their hosts.
    void Promise.resolve().then(readSlot);
  }, [readSlot]);
  const Observer = (globalThis as { MutationObserver?: ChildListObserver }).MutationObserver;
  useEffect(() => {
    const host = authoredHost.current;
    if (!authored || !host || !Observer) return;
    const observer = new Observer(readSlot);
    observer.observe(host, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
    };
  }, [Observer, authored, readSlot]);
  const showGenerated = reports.size
    ? !slots.some(([slot, content]) => slotIsPresent(slot, content, reports))
    : !(authoredContent ?? committedContent);
  const more = variant === 'load-more';
  const empty = showGenerated && !more && !pages;
  if (!authored && !more && !pages) return null;
  const compact = variant === 'compact' || (available ?? deviceWidth) < compactBelow;
  const text = {
    ...typography['body-1'],
    color: tokens['ki-pagination-item-fg'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-medium'],
  };
  const buttonTheme = {
    ...context,
    value: {
      ...theme,
      tokens: {
        ...tokens,
        'ki-button-md-radius': tokens['ki-pagination-item-radius'],
        'ki-button-md-height': tokens['ki-pagination-item-size'],
        'ki-button-quaternary-neutral-rest-fg': tokens['ki-pagination-item-fg'],
        'ki-button-quaternary-neutral-rest-bg': tokens['ki-pagination-item-bg'],
        'ki-button-quaternary-selected-fg': tokens['ki-pagination-current-fg'],
        'ki-button-quaternary-selected-bg': tokens['ki-pagination-current-bg'],
      },
    },
  };

  function pageAction(number: number, position: 'previous' | 'next' | 'page'): ReactElement {
    const isPage = position === 'page';
    const current = isPage && number === page;
    const disabled = number < 1 || number > pages;
    const href = disabled ? undefined : nativePageHref(hrefTemplate, number);
    const name = isPage
      ? pageLabel.replaceAll('{page}', String(number))
      : position === 'previous'
        ? previousLabel
        : nextLabel;
    const pointsLeft = (position === 'previous') === (direction === 'ltr');
    const glyph = pointsLeft ? 'chevron-left' : 'chevron-right';
    return (
      <Control
        key={isPage ? number : position}
        role={href ? 'link' : 'button'}
        label={name}
        state={{ selected: current }}
        disabled={disabled}
        variant="quaternary"
        tone="neutral"
        size="md"
        loading={false}
        toggle={false}
        selected={current}
        onActivate={() => {
          if (!current && onKiPageChange?.({ page: number }) === false) return;
          if (href) navigateNative(href, context.route);
        }}
      >
        {(ink) =>
          isPage ? (
            <Text style={{ ...text, color: ink, fontVariant: ['tabular-nums'] }}>{number}</Text>
          ) : getIcon(glyph) ? (
            <GlyphPresentationContext.Provider
              value={{ size: tokens['ki-pagination-link-arrow-icon-size'], color: ink }}
            >
              <KiIcon name={glyph} />
            </GlyphPresentationContext.Provider>
          ) : (
            <Text style={{ ...text, color: ink, flexShrink: 1 }}>{name}</Text>
          )
        }
      </Control>
    );
  }

  return (
    <View
      role={empty ? undefined : 'navigation'}
      importantForAccessibility={empty ? 'no' : 'yes'}
      accessibilityLabel={empty ? undefined : label}
      onLayout={(event) => {
        setAvailable(event.nativeEvent.layout.width);
        readSlot();
      }}
      style={{ direction, alignSelf: 'stretch' }}
    >
      {authored && (
        <GroupedControl.Provider
          value={{
            ...inheritedControl,
            paint: authoredPagePaint,
            onControlMountChange: Observer ? undefined : readAfterControlCommit,
            ...(!Observer && {
              decorate: (control, state) => (
                <PaginationSlotControl onMountChange={readAfterControlCommit}>
                  {inheritedControl?.decorate?.(control, state) ?? control}
                </PaginationSlotControl>
              ),
            }),
          }}
        >
          <Theme.Provider value={buttonTheme}>
            <View
              ref={authoredHost}
              onLayout={readSlot}
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: tokens['ki-pagination-gap'],
              }}
            >
              {slots.map(([slot, content]) => (
                <PaginationSlotPresence.Provider key={slot} value={registrars[slot]}>
                  {nativeContent(content, text)}
                </PaginationSlotPresence.Provider>
              ))}
            </View>
          </Theme.Provider>
        </GroupedControl.Provider>
      )}
      {showGenerated &&
        (more ? (
          <PaginationMore {...resolved} />
        ) : pages > 0 ? (
          <Theme.Provider value={buttonTheme}>
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: tokens[compact ? 'ki-pagination-compact-gap' : 'ki-pagination-gap'],
              }}
            >
              {pageAction(page - 1, 'previous')}
              {compact ? (
                <Text style={{ ...text, fontVariant: ['tabular-nums'] }}>
                  {compactLabel
                    .replaceAll('{page}', String(page))
                    .replaceAll('{pages}', String(pages))}
                </Text>
              ) : (
                pageItems(page, pages, siblings, boundaries).map((item, index) =>
                  item === 'gap' ? (
                    <Text
                      key={`gap-${String(index)}`}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      style={text}
                    >
                      {paginationGap}
                    </Text>
                  ) : (
                    pageAction(item, 'page')
                  ),
                )
              )}
              {pageAction(page + 1, 'next')}
            </View>
          </Theme.Provider>
        ) : null)}
    </View>
  );
}

function hasSlot(children: KiPaginationProps['children']): boolean {
  return Children.toArray(children).some((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? hasSlot(child.props.children)
      : child !== '',
  );
}
