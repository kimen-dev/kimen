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
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  isValidElement,
  useRef,
  useState,
} from 'react';
import type { ComponentRef, ReactElement, ReactNode } from 'react';
import { AccessibilityInfo, Text, View, useWindowDimensions } from 'react-native';
import type { AccessibilityRole, AccessibilityState } from 'react-native';

import '#kimen-glyph/chevron-left';
import '#kimen-glyph/chevron-right';
import { useAnnouncement } from './activity.js';
import { authoredChildren } from './authored-children.js';
import { Control } from './control.js';
import { resolveKiPaginationProps } from './generated/ki-pagination.js';
import { useLocalizer } from './locale-text.js';
import type { KiPaginationProps } from './generated/ki-pagination.js';
import { GlyphPresentationContext } from './glyph-presentation.js';
import { GroupedControl } from './grouped-control.js';
import type { ControlPaint } from './grouped-control.js';
import { KiButton } from './ki-button.js';
import { KiIcon } from './ki-icon.js';
import { nativeContent } from './native-content.js';
import { navigateNative } from './navigation.js';
import { Theme, useComponentTheme, useThemeContext } from './theme-context.js';

export type { KiPaginationProps } from './generated/ki-pagination.js';

const compactBelow = 480;

const currentPagePaint = 'ki-pagination-current' satisfies ControlPaint;

const PaginationSlotPresence = createContext<(() => () => void) | null>(null);

/** Hides this authored pagination child while it reports false. */
export function usePaginationSlotPresence(present: boolean): void {
  const register = use(PaginationSlotPresence);
  useLayoutEffect(() => (present ? undefined : register?.()), [present, register]);
}

function PaginationChild({
  identity,
  present,
  reportAbsence,
  children,
}: {
  identity: string;
  present: boolean;
  reportAbsence: (identity: string) => () => void;
  children: ReactNode;
}): ReactElement {
  const register = useCallback(() => reportAbsence(identity), [identity, reportAbsence]);
  return (
    <PaginationSlotPresence.Provider value={register}>
      <View style={{ display: present ? 'contents' : 'none' }}>{children}</View>
    </PaginationSlotPresence.Provider>
  );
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
  const localized = useLocalizer('ki-pagination');
  const { tokens, typography } = useComponentTheme('ki-pagination');
  const visible = nonnegativeInteger(shown);
  const count = nonnegativeInteger(total);
  const complete = visible !== undefined && count !== undefined && visible >= count;
  const status =
    visible !== undefined && count !== undefined
      ? (count === 1 && statusLabel === 'Showing {shown} of {total} results'
          ? localized('statusLabelOne', 'Showing {shown} of {total} result')
          : localized('statusLabel', statusLabel)
        )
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
  const counted = useRef<ComponentRef<typeof Text>>(null);
  const requested = useRef(false);
  // The button leaves with the last batch: screen-reader focus goes to the count.
  useEffect(() => {
    if (!complete || !requested.current || !counted.current) return;
    requested.current = false;
    AccessibilityInfo.sendAccessibilityEvent(counted.current, 'focus');
  }, [complete]);
  return (
    <View style={{ alignItems: 'center', gap: tokens['ki-pagination-more-gap'] }}>
      {!complete && (
        <View style={{ alignSelf: 'center' }}>
          <KiButton
            onClick={() => {
              requested.current = true;
              onKiLoadMore?.();
            }}
          >
            {localized('loadMoreLabel', loadMoreLabel)}
          </KiButton>
        </View>
      )}
      {status && (
        <Text
          ref={counted}
          accessible
          style={{ ...typography['caption-2'], color: tokens['ki-pagination-item-fg'] }}
        >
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
  const localized = useLocalizer('ki-pagination');
  const theme = useComponentTheme('ki-pagination', 'ki-button');
  const context = useThemeContext();
  const inheritedControl = use(GroupedControl);
  const { tokens, typography, direction, boldText } = theme;
  const { width: deviceWidth } = useWindowDimensions();
  const [available, setAvailable] = useState<number>();
  const [reports, setReports] = useState<ReadonlySet<{ identity: string }>>(() => new Set());
  const { page, pages } = paginationState(resolved.page, resolved.pages);
  const reportAbsence = useCallback((identity: string) => {
    const report = { identity };
    setReports((current) => new Set(current).add(report));
    return () => {
      setReports((current) => {
        const next = new Set(current);
        next.delete(report);
        return next;
      });
    };
  }, []);
  const slots = [
    ['previous', previous],
    ['children', children],
    ['next', next],
  ] as const;
  const authored = slots.flatMap(([slot, content]) =>
    authoredChildren(content).flatMap((child, index) =>
      typeof child === 'string' && !child.trim()
        ? []
        : [{ identity: `${slot}:${String(isValidElement(child) ? child.key : index)}`, child }],
    ),
  );
  const absent = new Set(Array.from(reports, ({ identity }) => identity));
  const showGenerated = authored.every(({ identity }) => absent.has(identity));
  const more = variant === 'load-more';
  const empty = showGenerated && !more && !pages;
  if (authored.length === 0 && !more && !pages) return null;
  const compact = variant === 'compact' || (available ?? deviceWidth) < compactBelow;
  const text = {
    ...typography['body-1'],
    color: tokens['ki-pagination-item-fg'],
    fontWeight:
      tokens[boldText ? 'ki-typography-weight-body-bold' : 'ki-typography-weight-body-medium'],
  };
  const row = {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    alignItems: 'center' as const,
    gap: tokens['ki-pagination-gap'],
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
        ...(theme.theme !== 'material3' && {
          'ki-button-quaternary-neutral-hover-bg': tokens['ki-pagination-arrow-hover-bg'],
          'ki-button-quaternary-neutral-hover-fg': tokens['ki-pagination-arrow-hover-fg'],
          'ki-button-quaternary-neutral-active-bg': tokens['ki-pagination-arrow-hover-bg'],
          'ki-button-quaternary-neutral-active-fg': tokens['ki-pagination-arrow-hover-fg'],
        }),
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
      ? localized('pageLabel', pageLabel).replaceAll('{page}', String(number))
      : position === 'previous'
        ? localized('previousLabel', previousLabel)
        : localized('nextLabel', nextLabel);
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
      testID={resolved.testID}
      role={empty ? undefined : 'navigation'}
      importantForAccessibility={empty ? 'no' : 'yes'}
      accessibilityLabel={empty ? undefined : localized('label', label)}
      onLayout={(event) => {
        setAvailable(event.nativeEvent.layout.width);
      }}
      style={{ direction, alignSelf: 'stretch' }}
    >
      {authored.length > 0 && (
        <GroupedControl.Provider value={{ ...inheritedControl, paint: authoredPagePaint }}>
          <Theme.Provider value={buttonTheme}>
            <View style={row}>
              {authored.map(({ identity, child }) => (
                <PaginationChild
                  key={identity}
                  identity={identity}
                  present={!absent.has(identity)}
                  reportAbsence={reportAbsence}
                >
                  {nativeContent(child, text)}
                </PaginationChild>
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
            <View style={compact ? { ...row, gap: tokens['ki-pagination-compact-gap'] } : row}>
              {pageAction(page - 1, 'previous')}
              {compact ? (
                <Text style={{ ...text, fontVariant: ['tabular-nums'] }}>
                  {localized('compactLabel', compactLabel)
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
