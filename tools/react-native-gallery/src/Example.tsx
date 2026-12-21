import type { KiAlertProps } from '@kimen/react-native/ki-alert';
import { KiAvatar } from '@kimen/react-native/ki-avatar';
import { KiButton } from '@kimen/react-native/ki-button';
import type { KiChipProps } from '@kimen/react-native/ki-chip';
import type {
  KiConversationHistoryItem,
  KiConversationListProps,
} from '@kimen/react-native/ki-conversation-list';
import type { KiFabMenuProps } from '@kimen/react-native/ki-fab-menu';
import type { KiFilterBarProps, KiFilterValue } from '@kimen/react-native/ki-filter-bar';
import { useKiFormField } from '@kimen/react-native/ki-form';
import type {
  KiFormProps,
  KiNativeFormController,
  KiNativeFormField,
} from '@kimen/react-native/ki-form';
import { KiIcon } from '@kimen/react-native/ki-icon';
import type { KiIconButtonProps } from '@kimen/react-native/ki-icon-button';
import type { KiListProps, KiListValue } from '@kimen/react-native/ki-list';
import type { KiMenuProps } from '@kimen/react-native/ki-menu';
import type { KiMenuItemProps } from '@kimen/react-native/ki-menu-item';
import type { KiMessageProps } from '@kimen/react-native/ki-message';
import type { KiPaginationProps } from '@kimen/react-native/ki-pagination';
import type { KiPopoverProps } from '@kimen/react-native/ki-popover';
import type {
  KiPromptInputAttachmentController,
  KiPromptInputProps,
  KiPromptInputSubmitDetail,
} from '@kimen/react-native/ki-prompt-input';
import type { KiSearchProps } from '@kimen/react-native/ki-search';
import type { KiSwitchProps } from '@kimen/react-native/ki-switch';
import { KiTableContent } from '@kimen/react-native/ki-table';
import type {
  KiTableContentProps,
  KiTableProps,
  KiTableSortDetail,
} from '@kimen/react-native/ki-table';
import type { KiTreeProps } from '@kimen/react-native/ki-tree';
import { KimenThemeProvider, useKimenTheme } from '@kimen/react-native/theme';
import type { NativeComponentTag } from '@kimen/react-native/theme';
import {
  createContext,
  createElement,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ComponentProps, ComponentRef, ComponentType, ReactNode, Ref } from 'react';
import { AccessibilityInfo, Image, Pressable, Text, TextInput, View } from 'react-native';
import type { PressableProps } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import hills from '../assets/hills.png';
import { components } from '../generated/registry';
import { writeClipboard } from './clipboard';
import { Action, GalleryLinkText, GalleryText, useGalleryFocus } from './controls';
import { copy } from './copy';
import type { Fixture, FixtureNode, FixtureSvgShape } from './model';
import { fixtureNodes } from './model';

type FixtureProps = Readonly<Record<string, unknown>>;
const inlineTextViews = new Set(['ki-format-date', 'ki-format-number', 'ki-relative-time']);
const ActionFeedback = createContext<((label: string) => void) | null>(null);

function metroImageUri() {
  const uri = Image.resolveAssetSource(hills)?.uri;
  return uri && /^https?:\/\//u.test(uri) ? uri : '';
}

function nativeExample(
  node: FixtureNode,
  key: number,
  overrides?: FixtureProps,
  registrations: readonly ReactNode[] = [],
  linkCaption?: 'body-1' | 'title-1',
): ReactNode {
  // The generator projects only values and slots admitted by this tag's contract.
  const Component = components[node.tag as NativeComponentTag] as ComponentType<FixtureProps>;
  const slots = Object.fromEntries(
    Object.entries(node.slots).map(([name, content]) => {
      const icon = content[0];
      if (
        node.tag === 'ki-fab' &&
        name === 'icon' &&
        content.length === 1 &&
        typeof icon !== 'string' &&
        typeof icon?.props['nativeGlyph'] === 'string'
      ) {
        return ['iconName', icon.props['nativeGlyph']];
      }
      const rendered = content.map((item, index) => {
        if (
          node.tag === 'ki-icon-button' &&
          name === 'selectedSlot' &&
          typeof item !== 'string' &&
          item.tag === 'svg' &&
          item.props['fill'] === 'currentColor'
        ) {
          return <Media key={index} node={item} selectedIconButton={node} />;
        }
        if (
          node.tag === 'ki-details' &&
          name === 'summarySlot' &&
          typeof item !== 'string' &&
          item.tag === 'heading'
        ) {
          return (
            <GalleryText key={index} heading summary>
              {item.children.filter((child) => typeof child === 'string').join(' ')}
            </GalleryText>
          );
        }
        if (
          node.tag === 'ki-card' &&
          name === 'header' &&
          typeof item !== 'string' &&
          item.tag === 'ki-link'
        ) {
          return nativeExample(item, index, undefined, [], 'title-1');
        }
        return paint(item, index);
      });
      return [name, rendered.length === 1 ? rendered[0] : rendered];
    }),
  );
  const props =
    node.tag === 'ki-image' && node.props['src'] === 'metro-asset:hills'
      ? { ...node.props, src: metroImageUri() }
      : node.props;
  const clipboard =
    node.tag === 'ki-copy-button' || node.tag === 'ki-code-block' ? { writeClipboard } : undefined;
  const pressed = props['pressed'];
  const toggle: Pick<KiIconButtonProps, 'toggle' | 'selected'> | undefined =
    node.tag === 'ki-icon-button' && typeof pressed === 'boolean' && props['toggle'] !== true
      ? { toggle: true, selected: pressed }
      : undefined;
  const example = createElement(
    Component,
    { key, ...props, ...slots, ...clipboard, ...toggle, ...overrides },
    ...node.children.map((child, index) => {
      if (linkCaption && node.props['inline'] !== true && typeof child === 'string') {
        return (
          <GalleryLinkText key={index} role={linkCaption}>
            {child}
          </GalleryLinkText>
        );
      }
      if (node.tag === 'ki-list-item' && typeof child !== 'string' && child.tag === 'ki-link') {
        return nativeExample(child, index, undefined, [], 'body-1');
      }
      if (
        node.tag === 'ki-reasoning' &&
        typeof child !== 'string' &&
        child.props['ordered'] === true
      )
        return <ReasoningSteps key={index} node={child} />;
      if (node.tag === 'ki-wizard-step' && typeof child === 'string') {
        return <GalleryText key={index}>{child}</GalleryText>;
      }
      // These collections identify members by their native component types.
      const directMember =
        typeof child !== 'string' &&
        ((node.tag === 'ki-form' && child.fieldName !== undefined) ||
          (node.tag === 'ki-checkbox-group' && child.tag === 'ki-checkbox') ||
          (node.tag === 'ki-chip-group' && child.tag === 'ki-chip') ||
          ((node.tag === 'ki-menu' ||
            node.tag === 'ki-menu-group' ||
            node.tag === 'ki-user-menu') &&
            child.tag === 'ki-menu-item'));
      return directMember ? nativeExample(child, index) : paint(child, index);
    }),
    ...registrations,
  );
  return inlineTextViews.has(node.tag) ? <GalleryText key={key}>{example}</GalleryText> : example;
}

function ReasoningSteps({ node }: { readonly node: FixtureNode }) {
  const { tokens, typography } = useKimenTheme();
  return (
    <View style={{ gap: tokens['ki-reasoning-summary-gap'] }}>
      {node.children.map((step, index) => {
        const value =
          typeof step === 'string'
            ? step
            : step.children.filter((child) => typeof child === 'string').join(' ');
        return (
          <Text key={index} style={{ ...typography['body-1'], color: tokens['ki-reasoning-fg'] }}>
            {index + 1}. {value}
          </Text>
        );
      })}
    </View>
  );
}

function paint(node: Fixture, key: number): ReactNode {
  if (typeof node === 'string') return node;
  if (node.clockOffset !== undefined)
    return <ClockedExample key={key} node={node} offset={node.clockOffset} />;
  switch (node.tag) {
    case 'ki-conversation-list':
      return <ConversationExample key={key} node={node} />;
    case 'ki-checkbox':
    case 'ki-switch':
      return <CheckedExample key={key} node={node} />;
    case 'ki-chip-group':
      return <ChipGroupExample key={key} node={node} />;
    case 'ki-fab-menu':
      return <FabMenuExample key={key} node={node} />;
    case 'ki-filter-bar':
      return <FilterBarExample key={key} node={node} />;
    case 'ki-list':
      return <ListExample key={key} node={node} />;
    case 'ki-tree':
      return <TreeExample key={key} node={node} />;
    case 'ki-menu-item':
      return <MenuItemExample key={key} node={node} />;
    case 'ki-message':
      return <MessageExample key={key} node={node} />;
    case 'ki-search':
      return <SearchExample key={key} node={node} />;
    case 'ki-tabs':
      return <TabsExample key={key} node={node} />;
    case 'ki-pagination':
      return <PaginationExample key={key} node={node} />;
    case 'ki-table':
      return <TableExample key={key} node={node} />;
    case 'table':
      return <KiTableContent key={key} {...(node.props as unknown as KiTableContentProps)} />;
    case 'code':
      return <InlineCode key={key} node={node} />;
    case 'svg':
    case 'image':
      return <Media key={key} node={node} />;
    case 'trigger':
      return <FixtureTrigger key={key} label={String(node.props['label'])} />;
    case 'strong':
      return (
        <GalleryText key={key} strong>
          {node.children.map((child, index) => paint(child, index))}
        </GalleryText>
      );
    case 'heading':
      return (
        <GalleryText key={key} heading>
          {node.children.filter((child) => typeof child === 'string').join(' ')}
        </GalleryText>
      );
    case 'group':
      return (
        <View
          key={key}
          style={
            node.props['grow'] === true
              ? { flexGrow: 1, flexShrink: 1, maxWidth: '100%' }
              : undefined
          }
        >
          {node.children.map((child, index) =>
            typeof child === 'string' ? (
              <GalleryText key={index}>{child}</GalleryText>
            ) : (
              paint(child, index)
            ),
          )}
        </View>
      );
    default:
      if (hasValueEvent(node.tag))
        return <ValueExample key={key} node={node} event={valueEvents[node.tag]} />;
      if (hasSelection(node)) return <SelectionExample key={key} node={node} />;
      return nativeExample(node, key);
  }
}

function hasSelection(node: FixtureNode) {
  return (
    (node.tag === 'ki-chip' && (node.props['type'] ?? 'filter') === 'filter') ||
    ((node.tag === 'ki-button' || node.tag === 'ki-icon-button') && node.props['toggle'] === true)
  );
}

function selectionProps(
  selected: boolean,
  choose: (selected: boolean) => void,
): Pick<KiChipProps, 'selected' | 'onKiChange'> {
  return { selected, onKiChange: (detail) => choose(detail.selected) };
}

function SelectionExample({ node }: { readonly node: FixtureNode }) {
  const [selected, setSelected] = useState(node.props['selected'] === true);
  return nativeExample(node, 0, selectionProps(selected, setSelected));
}

function ChipGroupExample({ node }: { readonly node: FixtureNode }) {
  const [selected, setSelected] = useState<ReadonlyMap<number, boolean>>(() => new Map());
  const children = node.children.map((child, index) => {
    if (
      typeof child === 'string' ||
      child.tag !== 'ki-chip' ||
      (child.props['type'] ?? node.props['type'] ?? 'filter') !== 'filter'
    )
      return child;
    const control = selectionProps(
      selected.get(index) ?? child.props['selected'] === true,
      (next) => setSelected((previous) => new Map(previous).set(index, next)),
    );
    return { ...child, props: { ...child.props, ...control } };
  });
  return nativeExample({ ...node, children }, 0);
}

function FabMenuExample({ node }: { readonly node: FixtureNode }) {
  const [open, setOpen] = useState(node.props['open'] === true);
  const [revealed, setRevealed] = useState(false);
  const threshold = node.state?.demo === 'fab-threshold';
  const children = threshold && !revealed ? node.children.slice(0, 1) : node.children;
  const control: Pick<KiFabMenuProps, 'open' | 'onKiOpen' | 'onKiClose'> = {
    open,
    onKiOpen: () => setOpen(true),
    onKiClose: () => setOpen(false),
  };
  return (
    <>
      {threshold && !revealed && (
        <Action label={copy.showContent} expanded={false} onPress={() => setRevealed(true)} />
      )}
      {nativeExample({ ...node, children }, 0, control)}
    </>
  );
}

function FilterBarExample({ node }: { readonly node: FixtureNode }) {
  const [value, setValue] = useState<KiFilterValue>();
  const control: Pick<KiFilterBarProps, 'value' | 'onKiFilterChange'> = {
    value,
    onKiFilterChange: (detail) => setValue(detail.value),
  };
  return nativeExample(node, 0, control);
}

function MessageExample({ node }: { readonly node: FixtureNode }) {
  const authoredIndex = node.props['branchIndex'];
  const [branchIndex, setBranchIndex] = useState(
    typeof authoredIndex === 'number' ? authoredIndex : undefined,
  );
  const [ratings, setRatings] = useState<Record<number, KiMessageProps['feedback']>>(() => ({
    1: 'bad',
    ...(typeof authoredIndex === 'number'
      ? { [authoredIndex]: node.props['feedback'] as KiMessageProps['feedback'] }
      : {}),
  }));
  const control: Pick<KiMessageProps, 'branchIndex' | 'onKiBranchChange'> = {
    branchIndex,
    onKiBranchChange: (detail) => setBranchIndex(detail.index),
  };
  if (branchIndex === undefined || node.state?.id !== 'reply-branches')
    return nativeExample(node, 0, control);
  const replies = [
    ['Start by checking the export settings.'],
    node.children,
    ['Open the export guide and choose the CSV format.'],
  ];
  const actions = (node.slots['actions'] ?? []).map((action) => {
    if (typeof action === 'string' || !action.messageAction) return action;
    const kind = action.messageAction;
    return {
      ...action,
      props: {
        ...action.props,
        pressed: ratings[branchIndex] === kind,
        onClick: () => setRatings((previous) => ({ ...previous, [branchIndex]: kind })),
      },
    };
  });
  return nativeExample(
    {
      ...node,
      children: replies[branchIndex - 1] ?? node.children,
      slots: { ...node.slots, actions },
    },
    0,
    { ...control, feedback: ratings[branchIndex] },
  );
}

function SearchExample({ node }: { readonly node: FixtureNode }) {
  const [value, setValue] = useState(() => String(node.props['value'] ?? ''));
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const children = node.children.filter(
    (child) =>
      typeof child === 'string' ||
      child.props['recent'] !== true ||
      !removed.has(
        String(
          child.props['value'] ??
            child.children.filter((text) => typeof text === 'string').join(''),
        ),
      ),
  );

  const control: Pick<KiSearchProps, 'value' | 'onKiInput' | 'onKiClear' | 'onKiRemoveRecent'> = {
    value,
    onKiInput: (detail) => setValue(detail.value),
    onKiClear: () => setValue(''),
    onKiRemoveRecent: (detail) => setRemoved((previous) => new Set(previous).add(detail.value)),
  };
  return nativeExample({ ...node, children }, 0, control);
}

function TabsExample({ node }: { readonly node: FixtureNode }) {
  const [value, setValue] = useState(() => fixtureValue(node.props['value']));
  const [revealed, setRevealed] = useState(false);
  const isDisabledTab = (child: Fixture): child is FixtureNode =>
    typeof child !== 'string' && child.tag === 'ki-tab' && child.props['disabled'] === true;
  const hasDisabledTab = node.children.some(isDisabledTab);
  const available = node.children.map((child) =>
    revealed && isDisabledTab(child)
      ? { ...child, props: { ...child.props, disabled: false } }
      : child,
  );
  const enabled = available.filter(
    (child): child is FixtureNode =>
      typeof child !== 'string' && child.tag === 'ki-tab' && child.props['disabled'] !== true,
  );
  const active = enabled.find((child) => child.props['value'] === value) ?? enabled[0];
  const children = available.map((child) => {
    if (typeof child === 'string' || child.tag !== 'ki-tab' || !child.slots['icon']) return child;
    const selection = child === active ? 'selected' : 'unselected';
    const inkToken =
      child.props['disabled'] === true
        ? `ki-tab-${selection}-disabled-fg`
        : node.props['variant'] === 'secondary'
          ? `ki-tabs-secondary-${selection}-rest-fg`
          : `ki-tab-${selection}-rest-fg`;
    return {
      ...child,
      slots: {
        ...child.slots,
        icon: child.slots['icon'].map((icon) =>
          typeof icon === 'string' || icon.tag !== 'svg'
            ? icon
            : { ...icon, props: { ...icon.props, inkToken, sizeToken: 'ki-tab-icon-size' } },
        ),
      },
    };
  });
  return (
    <>
      {hasDisabledTab && (
        <Action
          label={revealed ? copy.hideContent : copy.showContent}
          expanded={revealed}
          onPress={() => setRevealed((previous) => !previous)}
        />
      )}
      {nativeExample({ ...node, children }, 0, {
        value,
        onKiChange: (detail: { readonly value: string }) => setValue(detail.value),
      })}
    </>
  );
}

function ListExample({ node }: { readonly node: FixtureNode }) {
  const authored = node.props['value'];
  const initial =
    authored === null ||
    typeof authored === 'string' ||
    (Array.isArray(authored) && authored.every((entry) => typeof entry === 'string'))
      ? authored
      : undefined;
  const [value, setValue] = useState<KiListValue | undefined>(initial);
  const control: Pick<KiListProps, 'value' | 'onKiChange'> = {
    ...(value === undefined ? {} : { value }),
    onKiChange: (detail) => setValue(detail.value),
  };
  return nativeExample(node, 0, control);
}

function TreeExample({ node }: { readonly node: FixtureNode }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>();
  function project(item: Fixture): Fixture {
    if (typeof item === 'string' || item.tag !== 'ki-tree-item' || !selected) return item;
    return {
      ...item,
      props: { ...item.props, selected: selected.has(String(item.props['itemKey'])) },
      children: item.children.map(project),
    };
  }
  const control: Pick<KiTreeProps, 'onKiSelectionChange'> = {
    onKiSelectionChange: ({ selectedItems }) =>
      setSelected(new Set(selectedItems.map(({ key }) => key))),
  };
  return nativeExample({ ...node, children: node.children.map(project) }, 0, control);
}

function MenuItemExample({ node }: { readonly node: FixtureNode }) {
  const [checked, setChecked] = useState(node.props['checked'] === true);
  const type = node.props['type'];
  const control: Pick<KiMenuItemProps, 'checked' | 'onClick'> = {
    checked,
    onClick: () => setChecked((previous) => type === 'radio' || !previous),
  };
  return nativeExample(node, 0, type === 'checkbox' || type === 'radio' ? control : undefined);
}

const menuItem = (node: Fixture): node is FixtureNode =>
  typeof node !== 'string' && node.tag === 'ki-menu-item';

function MenuExample({ node }: { readonly node: FixtureNode }) {
  const [selected, setSelected] = useState<ReadonlyMap<string, boolean>>(() => new Map());
  function project(item: Fixture): Fixture {
    if (typeof item === 'string') return item;
    if (item.tag === 'ki-menu-group') return { ...item, children: item.children.map(project) };
    const checked = selected.get(String(item.props['value']));
    return checked !== undefined && menuItem(item)
      ? { ...item, props: { ...item.props, checked } }
      : item;
  }
  const control: Pick<KiMenuProps, 'onKiSelect' | 'anchor'> = {
    ...(node.slots['anchor'] ? {} : { anchor: <FixtureTrigger label={copy.open} /> }),
    onKiSelect: ({ value, checked }) => {
      if (checked === undefined) return;
      const groups = [
        node.children.filter(menuItem),
        ...node.children.flatMap((item) =>
          typeof item !== 'string' && item.tag === 'ki-menu-group'
            ? [item.children.filter(menuItem)]
            : [],
        ),
      ];
      const group = groups.find((siblings) =>
        siblings.some((item) => item.props['value'] === value && item.props['type'] === 'radio'),
      );
      setSelected((previous) => {
        const next = new Map(previous);
        for (const item of group ?? []) {
          const key = item.props['value'];
          if (typeof key === 'string' && item.props['type'] === 'radio')
            next.set(key, key === value);
        }
        next.set(value, checked);
        return next;
      });
    },
  };
  return nativeExample({ ...node, children: node.children.map(project) }, 0, control);
}

function PopoverExample({ node }: { readonly node: FixtureNode }) {
  const [open, setOpen] = useState(node.props['open'] === true);
  const control: Pick<KiPopoverProps, 'open' | 'onKiOpen' | 'onKiClose' | 'for'> = {
    open,
    onKiOpen: () => setOpen(true),
    onKiClose: () => setOpen(false),
    ...(node.slots['for'] ? {} : { for: <FixtureTrigger label={copy.open} /> }),
  };
  return nativeExample(node, 0, control);
}

function TableExample({ node }: { readonly node: FixtureNode }) {
  const [sort, setSort] = useState<KiTableSortDetail>();
  const [selected, setSelected] = useState<ReadonlySet<string>>();
  const control: Pick<KiTableProps, 'onKiSort' | 'onKiSelectionChange'> = {
    onKiSort: setSort,
    onKiSelectionChange: (detail) => setSelected(new Set(detail.keys)),
  };
  const children = node.children.map((child) => {
    if (typeof child === 'string' || child.tag !== 'table') return child;
    const table = child.props as unknown as KiTableContentProps;
    const index = sort ? table.columns.findIndex(({ sortKey }) => sortKey === sort.key) : -1;
    const column = table.columns[index];
    const rows = selected
      ? table.rows.map((row) => ({ ...row, selected: selected.has(row.dataKey ?? '') }))
      : table.rows;
    if (!sort || !column) return { ...child, props: { ...table, rows } };

    const columns = table.columns.map((entry) => {
      const definition = { ...entry };
      delete definition.sortDirection;
      return entry === column ? { ...definition, sortDirection: sort.direction } : definition;
    });
    const sign = sort.direction === 'ascending' ? 1 : -1;
    const ordered = [...rows].sort((first, second) => {
      const left = String(first.cells[index] ?? '');
      const right = String(second.cells[index] ?? '');
      return sign * left.localeCompare(right, undefined, { numeric: column.numeric === true });
    });
    return { ...child, props: { ...table, columns, rows: ordered } };
  });
  return nativeExample({ ...node, children }, 0, control);
}

function ClockedExample({ node, offset }: { readonly node: FixtureNode; readonly offset: number }) {
  const [date] = useState(() => new Date(Date.now() + offset).toISOString());
  return nativeExample(node, 0, { date });
}

function ConversationExample({ node }: { readonly node: FixtureNode }) {
  const [items, setItems] = useState<readonly KiConversationHistoryItem[]>(() => {
    const now = new Date();
    const authored = JSON.parse(
      String(node.props['itemsJson'] ?? '[]'),
    ) as KiConversationHistoryItem[];
    return authored.map((item) => {
      const offset = node.conversationDayOffsets?.[item.id];
      if (offset === undefined) return item;
      const updated = new Date(now);
      updated.setDate(updated.getDate() + offset);
      updated.setHours(12, 0, 0, 0);
      return { ...item, updated: updated.getTime() };
    });
  });
  const [current, setCurrent] = useState(
    node.props['current'] as KiConversationListProps['current'],
  );
  const props: KiConversationListProps = {
    items,
    current,
    onKiOpenConversation: ({ id }) => setCurrent(id),
    onKiDelete: ({ id }) => {
      setItems((previous) => previous.filter((item) => item.id !== id));
      setCurrent((previous) => (previous === id ? undefined : previous));
    },
    onKiPin: ({ id, pinned }) => {
      setItems((previous) => previous.map((item) => (item.id === id ? { ...item, pinned } : item)));
    },
    onKiRename: ({ id, title }) => {
      setItems((previous) => previous.map((item) => (item.id === id ? { ...item, title } : item)));
    },
  };
  return nativeExample(node, 0, { ...props });
}

function FixtureTrigger({
  label,
  onFocus,
  onBlur,
  onPress,
  onAccessibilityTap,
  ...pressable
}: PressableProps & {
  readonly label: string;
  readonly ref?: Ref<ComponentRef<typeof Pressable>>;
}) {
  const { tokens } = useKimenTheme();
  const { focus, blur, outline } = useGalleryFocus();
  const feedback = use(ActionFeedback);
  const activate = () => feedback?.(label);
  const target = tokens['ki-layout-touch-target'];
  return (
    <Pressable
      {...pressable}
      accessibilityRole="button"
      accessibilityLabel={label}
      focusable
      onPress={onPress ?? activate}
      onAccessibilityTap={onAccessibilityTap ?? (onPress ? undefined : activate)}
      onFocus={(event) => {
        focus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        blur();
        onBlur?.(event);
      }}
      style={{ minWidth: target, minHeight: target, justifyContent: 'center', ...outline }}
    >
      <GalleryText>{label}</GalleryText>
    </Pressable>
  );
}

function isTrigger(node: Fixture | undefined): node is FixtureNode {
  return typeof node === 'object' && node.tag === 'trigger';
}

function dialogFooter(node: FixtureNode, close: () => void): FixtureProps {
  const footer = node.slots['footer'] ?? [];
  const lastAction = footer.filter(isTrigger).at(-1);
  if (!lastAction) return {};
  // The authored footer orders Cancel before Confirm. The primary action uses
  // the dialog's native confirmation callback.
  return {
    confirmLabel: String(lastAction.props['label']),
    footer: footer
      .filter((item) => item !== lastAction)
      .map((item, index) =>
        isTrigger(item) ? (
          <FixtureTrigger
            key={index}
            label={String(item.props['label'])}
            onPress={close}
            onAccessibilityTap={close}
          />
        ) : (
          paint(item, index)
        ),
      ),
  };
}

const svgShapes = { circle: Circle, path: Path, rect: Rect };

function InlineCode({ node }: { readonly node: FixtureNode }) {
  const { tokens, typography } = useKimenTheme();
  return (
    <Text
      style={{
        ...typography['body-1'],
        fontFamily: tokens['ki-typography-family-mono'],
        color: tokens['ki-text-high-em'],
      }}
    >
      {node.children.map((child, index) => paint(child, index))}
    </Text>
  );
}

function Media({
  node,
  selectedIconButton,
}: {
  readonly node: FixtureNode;
  readonly selectedIconButton?: FixtureNode;
}) {
  const { tokens } = useKimenTheme();
  const controlSize = (selectedIconButton?.props['size'] ?? 'md') as NonNullable<
    KiIconButtonProps['size']
  >;
  const size =
    (selectedIconButton ? tokens[`ki-icon-button-${controlSize}-icon-size`] : undefined) ??
    (node.props['sizeToken'] === 'ki-tab-icon-size' ? tokens['ki-tab-icon-size'] : undefined) ??
    tokens['ki-icon-size-md'] ??
    tokens['ki-layout-spacing-lg'];
  const nativeGlyph = node.props['nativeGlyph'];
  if (typeof nativeGlyph === 'string') return <KiIcon name={nativeGlyph} />;
  if (node.tag === 'image' && typeof node.props['uri'] === 'string') {
    return (
      <Image
        source={{ uri: node.props['uri'] }}
        accessibilityLabel={String(node.props['label'] ?? '')}
        style={{ width: size, height: size }}
      />
    );
  }
  const shapes = node.props['shapes'] as readonly FixtureSvgShape[];
  const { stroke: rootStroke, strokeWidth: rootStrokeWidth } = node.props;
  const variant = (selectedIconButton?.props['variant'] ?? 'secondary') as NonNullable<
    KiIconButtonProps['variant']
  >;
  const selectedVariant = variant === 'tertiary' ? 'secondary' : variant;
  const requestedInk = tokens[node.props['inkToken'] as keyof typeof tokens];
  const ink = selectedIconButton
    ? (tokens[`ki-icon-button-${selectedVariant}-selected-fg`] ?? tokens['ki-text-high-em'])
    : typeof requestedInk === 'string'
      ? requestedInk
      : tokens['ki-text-high-em'];
  function color(value: string) {
    const [, name] = /^var\(--(ki-[\w-]+)\)$/u.exec(value) ?? [];
    if (!name) return value;
    const token = tokens[name as keyof typeof tokens];
    return typeof token === 'string' ? token : ink;
  }

  return (
    <Svg
      accessible={false}
      width={
        typeof node.props['width'] === 'number' || typeof node.props['width'] === 'string'
          ? node.props['width']
          : size
      }
      height={
        typeof node.props['height'] === 'number' || typeof node.props['height'] === 'string'
          ? node.props['height']
          : size
      }
      color={ink}
      viewBox={String(node.props['viewBox'] ?? '')}
      fill={color(String(node.props['fill'] ?? 'currentColor'))}
      {...(typeof rootStroke === 'string' ? { stroke: color(rootStroke) } : {})}
      {...(typeof rootStrokeWidth === 'string' ? { strokeWidth: rootStrokeWidth } : {})}
    >
      {shapes.map(({ tag, geometry, fill, stroke, strokeWidth }, index) => {
        const Shape = svgShapes[tag];
        return (
          <Shape
            key={index}
            {...geometry}
            {...(fill ? { fill: color(fill) } : {})}
            {...(stroke ? { stroke: color(stroke) } : {})}
            {...(strokeWidth ? { strokeWidth } : {})}
          />
        );
      })}
    </Svg>
  );
}

type ValueEvent = 'onChange' | 'onInput' | 'onKiChange' | 'onKiInput';
type ValueEvents = {
  [Tag in keyof typeof components]?: Extract<
    keyof ComponentProps<(typeof components)[Tag]>,
    ValueEvent
  >;
};
type FixtureValue = string | string[] | number | undefined;

// Each event name is checked against the component that emits it.
const valueEvents = {
  'ki-combobox': 'onChange',
  'ki-date-picker': 'onInput',
  'ki-input': 'onInput',
  'ki-number-input': 'onChange',
  'ki-prompt-input': 'onInput',
  'ki-radio-group': 'onChange',
  'ki-rating': 'onKiChange',
  'ki-segmented-control': 'onKiChange',
  'ki-select': 'onChange',
  'ki-slider': 'onChange',
  'ki-textarea': 'onInput',
  'ki-time-input': 'onInput',
  'ki-time-slot-picker': 'onKiChange',
} satisfies ValueEvents;

function hasValueEvent(tag: string): tag is keyof typeof valueEvents {
  return Object.hasOwn(valueEvents, tag);
}

function fixtureValue(value: unknown): FixtureValue {
  if (typeof value === 'string' || typeof value === 'number') return value;
  if (Array.isArray(value) && value.every((item) => typeof item === 'string')) return value;
  return undefined;
}

function destinationPage(href: unknown): number | undefined {
  if (typeof href !== 'string') return undefined;
  const page = Number(/^\?page=([1-9]\d*)$/u.exec(href)?.[1]);
  return Number.isSafeInteger(page) ? page : undefined;
}

function PaginationExample({ node }: { readonly node: FixtureNode }) {
  const theme = useKimenTheme();
  const authoredCurrent = node.children.find(
    (child): child is FixtureNode => typeof child !== 'string' && child.props['current'] === true,
  );
  const initialPage = typeof node.props['page'] === 'number' ? node.props['page'] : undefined;
  const initialShown = typeof node.props['shown'] === 'number' ? node.props['shown'] : undefined;
  const total = typeof node.props['total'] === 'number' ? node.props['total'] : undefined;
  const [page, setPage] = useState(
    initialPage ?? destinationPage(authoredCurrent?.props['href']) ?? 1,
  );
  const [shown, setShown] = useState(initialShown);
  const results = useRef<ComponentRef<typeof View>>(null);
  const showResults = node.state?.demo === 'page-results';
  const previous = useRef(page);
  useLayoutEffect(() => {
    if (results.current && previous.current !== page) {
      AccessibilityInfo.sendAccessibilityEvent(results.current, 'focus');
    }
    previous.current = page;
  }, [page]);
  const controls: Pick<KiPaginationProps, 'page' | 'shown' | 'onKiPageChange' | 'onKiLoadMore'> = {
    page,
    shown,
    onKiPageChange: ({ page: next }) => setPage(next),
    onKiLoadMore: () => {
      if (total !== undefined && initialShown !== undefined)
        setShown((previous) => Math.min(total, (previous ?? 0) + Math.max(1, initialShown)));
    },
  };
  const children = node.children.map((child) =>
    typeof child !== 'string' && child.tag === 'ki-button' && Object.hasOwn(child.props, 'href')
      ? {
          ...child,
          props: { ...child.props, current: destinationPage(child.props['href']) === page },
        }
      : child,
  );
  return (
    <KimenThemeProvider
      theme={() => theme}
      onNavigate={(href) => {
        const next = destinationPage(href);
        if (next !== undefined) setPage(next);
      }}
    >
      {nativeExample({ ...node, children }, 0, controls)}
      {showResults && (
        <View
          ref={results}
          accessible
          accessibilityRole="header"
          accessibilityLabel={copy.pageResults(page)}
        >
          <GalleryText>{copy.pageResults(page)}</GalleryText>
        </View>
      )}
    </KimenThemeProvider>
  );
}

function CheckedExample({ node }: { readonly node: FixtureNode }) {
  const [checked, setChecked] = useState(node.props['checked'] === true);
  const control: Pick<KiSwitchProps, 'checked' | 'onChange'> = {
    checked,
    onChange: ({ checked: next }) => setChecked(next),
  };
  return <>{nativeExample(node, 0, control)}</>;
}

function ValueExample({ node, event }: { readonly node: FixtureNode; readonly event: ValueEvent }) {
  const [value, setValue] = useState(() => fixtureValue(node.props['value']));
  return (
    <>
      {nativeExample(node, 0, {
        value,
        [event]: (detail: { readonly value: FixtureValue }) => setValue(detail.value),
      })}
    </>
  );
}

function FormFieldRegistration({ field }: { readonly field: KiNativeFormField }) {
  useKiFormField(field);
  return null;
}

function AuthoredFormExample({ node }: { readonly node: FixtureNode }) {
  const [values, setValues] = useState<Readonly<Record<string, string>>>({});
  const [submission, setSubmission] = useState<string>();
  const registrations: ReactNode[] = [];
  const children = node.children.map((child) => {
    if (typeof child === 'string' || child.fieldName === undefined) return child;
    const name = child.fieldName;
    const initial = String(child.props['value'] ?? '');
    const value = values[name] ?? initial;
    registrations.push(
      <FormFieldRegistration
        key={name}
        field={{
          name,
          value,
          label: String(child.props['label'] ?? name),
          disabled: child.props['disabled'] === true,
          validate: () =>
            child.props['required'] === true && !value.trim()
              ? String(node.props['requiredFieldLabel'] ?? 'Required')
              : undefined,
          reset: () => {
            setValues({});
            setSubmission(undefined);
          },
        }}
      />,
    );
    return {
      ...child,
      props: {
        ...child.props,
        value,
        onInput: ({ value }: { value: string }) =>
          setValues((previous) => ({ ...previous, [name]: value })),
      },
    };
  });
  const control: Pick<KiFormProps, 'onKiSubmit'> = {
    onKiSubmit: ({ values }) => setSubmission(copy.submitted(values)),
  };
  return (
    <>
      {nativeExample({ ...node, children }, 0, control, registrations)}
      {submission && <GalleryText>{submission}</GalleryText>}
    </>
  );
}

function ShippingFormExample({ node }: { readonly node: FixtureNode }) {
  const form = useRef<KiNativeFormController>(null);
  const [submission, setSubmission] = useState<string>();
  const control: Pick<KiFormProps, 'formRef' | 'actions' | 'onKiSubmit'> = {
    formRef: form,
    actions: (
      <>
        <KiButton variant="primary" onClick={() => form.current?.submit()}>
          {String(node.props['submitLabel'] ?? copy.submit)}
        </KiButton>
        <KiButton
          onClick={() => {
            form.current?.reset();
            setSubmission(undefined);
          }}
        >
          {String(node.props['resetLabel'] ?? copy.reset)}
        </KiButton>
      </>
    ),
    onKiSubmit: ({ values }) => setSubmission(copy.submitted(values)),
  };
  return (
    <>
      {nativeExample(node, 0, control)}
      {submission && <GalleryText>{submission}</GalleryText>}
    </>
  );
}

function OverlayExample({ node }: { readonly node: FixtureNode }) {
  const { tokens } = useKimenTheme();
  const nonModal = node.tag === 'ki-drawer' && node.props['modal'] === false;
  const [open, setOpen] = useState(node.props['open'] === true);
  const [pageSelected, setPageSelected] = useState(false);
  const [status, setStatus] = useState<string>();
  const openerRef = useRef<ComponentRef<typeof Pressable>>(null);
  const close = () => setOpen(false);
  const finish = (message: string) => {
    setStatus(message);
    close();
  };
  const drawerActions: Record<string, () => void> = {
    Cancel: close,
    Save: close,
    Email: () => finish(copy.drawerEmail),
    'Copy link': () => {
      void writeClipboard(copy.drawerDemoLink).then(
        () => finish(copy.drawerLinkCopied),
        () => finish(copy.drawerLinkFailed),
      );
    },
  };
  const footer = node.slots['footer']?.map((item, index) => {
    if (typeof item !== 'string' && item.tag === 'ki-button') {
      const action =
        drawerActions[item.children.filter((text) => typeof text === 'string').join(' ')];
      if (action) return nativeExample(item, index, { onClick: action });
    }
    return paint(item, index);
  });
  const overlay = (
    <>
      {(!nonModal || !open) && (
        <Action
          label={copy.open}
          onPress={() => {
            setStatus(undefined);
            setOpen(true);
          }}
          ref={openerRef}
        />
      )}
      {status && (
        <View accessibilityLiveRegion="polite">
          <GalleryText>{status}</GalleryText>
        </View>
      )}
      {nativeExample(node, 0, {
        ...(node.tag === 'ki-dialog' ? dialogFooter(node, close) : { footer }),
        open,
        openerRef,
        onKiClose: (detail: { readonly reason: string }) => {
          if (node.state?.demo === 'guarded-drawer' && detail.reason === 'backdrop') return false;
          close();
        },
        onKiConfirm: close,
      })}
    </>
  );
  if (!nonModal) return overlay;
  return (
    <View style={{ flexDirection: 'column', gap: tokens['ki-layout-spacing-md'] }}>
      <Action
        label={copy.drawerPageAction}
        selected={pageSelected}
        onPress={() => setPageSelected((selected) => !selected)}
      />
      <View
        style={{ position: 'relative', overflow: 'hidden', minHeight: tokens['ki-drawer-size'] }}
      >
        {overlay}
      </View>
    </View>
  );
}

function FilterPopover({ node }: { readonly node: FixtureNode }) {
  const [committed, setCommitted] = useState(() =>
    [...fixtureNodes(node)].flatMap(({ tag, props }) =>
      tag === 'ki-checkbox' && props['checked'] === true ? [String(props['value'])] : [],
    ),
  );
  const [draft, setDraft] = useState(committed);
  const [open, setOpen] = useState(false);

  function project(item: Fixture): Fixture {
    if (typeof item === 'string') return item;
    let props = item.props;
    if (item.tag === 'ki-checkbox-group') {
      props = {
        ...props,
        value: draft,
        onKiChange: ({ value }: { value: string[] }) => setDraft(value),
      };
    } else if (item.tag === 'ki-button') {
      if (item.children.includes('Clear')) props = { ...props, onClick: () => setDraft([]) };
      if (item.children.includes('Apply'))
        props = {
          ...props,
          onClick: () => {
            setCommitted(draft);
            setOpen(false);
          },
        };
    }
    return { ...item, props, children: item.children.map(project) };
  }

  return nativeExample({ ...node, children: node.children.map(project) }, 0, {
    open,
    onKiOpen: () => {
      setDraft(committed);
      setOpen(true);
    },
    onKiClose: () => setOpen(false),
  });
}

function LoadingExample({ node }: { readonly node: FixtureNode }) {
  const [loading, setLoading] = useState(false);
  const [activations, setActivations] = useState(0);
  return (
    <>
      {nativeExample(node, 0, {
        loading,
        onClick: () => {
          setActivations((count) => count + 1);
          setLoading(true);
        },
      })}
      <GalleryText>{copy.activations(activations)}</GalleryText>
      <Action label={copy.stopLoading} disabled={!loading} onPress={() => setLoading(false)} />
    </>
  );
}

function RoutingExample({ node }: { readonly node: FixtureNode }) {
  const theme = useKimenTheme();
  const [destination, setDestination] = useState<string>();
  const children = node.children.map((child) =>
    typeof child !== 'string' && child.tag === 'ki-mobile-nav-item' && destination
      ? { ...child, props: { ...child.props, current: child.props['href'] === destination } }
      : child,
  );
  return (
    <KimenThemeProvider theme={() => theme} onNavigate={setDestination}>
      {nativeExample({ ...node, children }, 0)}
      {destination && <GalleryText>{copy.openedRoute(destination)}</GalleryText>}
    </KimenThemeProvider>
  );
}

function RevealableExample({ node }: { readonly node: FixtureNode }) {
  const [revealed, setRevealed] = useState(false);
  const props = node.tag === 'ki-wizard-step' ? { active: revealed } : { disabled: !revealed };
  return (
    <>
      <Action
        label={revealed ? copy.hideContent : copy.showContent}
        expanded={revealed}
        onPress={() => setRevealed((previous) => !previous)}
      />
      {paint({ ...node, props: { ...node.props, ...props } }, 0)}
    </>
  );
}

function ProgrammaticOpenExample({ node }: { readonly node: FixtureNode }) {
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);
  useLayoutEffect(() => {
    if (requested) {
      setOpen(true);
      setRequested(false);
    }
  }, [requested]);

  return (
    <>
      <Action
        label={copy.open}
        onPress={() => {
          // Reset the host prop before requesting another open. Some overlays
          // own their dismiss state and do not report the close to the host.
          setOpen(false);
          setRequested(true);
        }}
      />
      {nativeExample(node, 0, { open, onKiClose: () => setOpen(false) })}
    </>
  );
}

function TraversalExample({ node }: { readonly node: FixtureNode }) {
  const [selected, setSelected] = useState<string>();
  const [toolbar, setToolbar] = useState(true);
  const toggle = node.state?.demo === 'toggle-toolbar';
  const stop = (label: string) => (
    <Action label={label} selected={selected === label} onPress={() => setSelected(label)} />
  );
  return (
    <>
      {toggle && (
        <Action
          label={copy.toolbarMode}
          role="checkbox"
          checked={toolbar}
          onPress={() => setToolbar((value) => !value)}
        />
      )}
      {stop(copy.earlierControl)}
      {nativeExample(node, 0, toggle ? { toolbar } : undefined)}
      {node.tag !== 'ki-fab' && stop(copy.laterControl)}
    </>
  );
}

function ChipRemovalExample({ node }: { readonly node: FixtureNode }) {
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [recipient, setRecipient] = useState('');
  const { tokens, typography } = useKimenTheme();
  const focus = useGalleryFocus();
  return (
    <>
      <TextInput
        ref={field}
        accessibilityLabel={copy.recipientField}
        value={recipient}
        onChangeText={setRecipient}
        placeholder={copy.recipientField}
        placeholderTextColor={tokens['ki-text-med-em']}
        onFocus={focus.focus}
        onBlur={focus.blur}
        style={{
          ...typography['body-1'],
          color: tokens['ki-text-high-em'],
          minWidth: tokens['ki-layout-touch-target'],
          minHeight: tokens['ki-layout-touch-target'],
          ...focus.outline,
        }}
      />
      {nativeExample(node, 0, { openerRef: field })}
    </>
  );
}

function ScrollbackExample({ node }: { readonly node: FixtureNode }) {
  const { tokens } = useKimenTheme();
  return (
    <View style={{ flex: 1, maxHeight: 2 * tokens['ki-layout-spacing-20xl'] }}>
      {nativeExample(node, 0)}
    </View>
  );
}

function AlertDeviceExample({ node }: { readonly node: FixtureNode }) {
  const [dismissed, setDismissed] = useState(0);
  const [action, setAction] = useState<{ label: string; count: number }>();
  const activate = (label: string) =>
    setAction((previous) => ({ label, count: (previous?.count ?? 0) + 1 }));
  const passive = node.state?.demo === 'passive-alert';
  const actions = node.slots['actions']?.map((item, index) => {
    if (typeof item !== 'string' && item.tag === 'ki-button') {
      return nativeExample(item, index, { onClick: () => activate(fixtureLabel(item)) });
    }
    return paint(item, index);
  });
  const control: Pick<KiAlertProps, 'actions' | 'onKiDismiss'> = {
    actions,
    onKiDismiss: () => setDismissed((count) => count + 1),
  };
  return (
    <>
      {nativeExample(node, 0, control)}
      {passive ? (
        <Action
          label={copy.save}
          onPress={() => activate(copy.save)}
          selected={action?.label === copy.save}
        />
      ) : (
        <GalleryText>{copy.dismissals(dismissed)}</GalleryText>
      )}
      {!passive && action && (
        <>
          <GalleryText>{copy.activated(action.label)}</GalleryText>
          <GalleryText>{copy.activations(action.count)}</GalleryText>
        </>
      )}
    </>
  );
}

function ComposerExample({ node }: { readonly node: FixtureNode }) {
  const feedback = use(ActionFeedback);
  const [submission, setSubmission] = useState<KiPromptInputSubmitDetail>();
  const [stopped, setStopped] = useState(false);
  const report = { id: 'report', kind: 'file', label: 'report.csv' };
  const attachmentRef = useRef<KiPromptInputAttachmentController>(null);
  const initialAttachments = useMemo(
    () => [
      { uri: 'file:///incidents-q3.csv', name: 'incidents-q3.csv', type: 'text/csv', size: 16 },
      { uri: 'file:///photo.png', name: 'photo.png', type: 'image/png', size: 5 },
    ],
    [],
  );
  const seeded = useRef(false);
  useLayoutEffect(() => {
    if (node.props['label'] === 'Draft with attachments' && !seeded.current) {
      seeded.current = true;
      attachmentRef.current?.addAttachments(initialAttachments);
    }
  }, [node, initialAttachments]);
  const control: Pick<
    KiPromptInputProps,
    'onKiSubmit' | 'pickAttachments' | 'onKiSuggest' | 'status' | 'onKiStop' | 'attachmentRef'
  > = {
    onKiSubmit: (detail) => {
      feedback?.(detail.text);
      setSubmission(detail.files.length || detail.tokens?.length ? detail : undefined);
    },
  };
  if (node.props['accept']) {
    control.pickAttachments = () => initialAttachments;
    control.attachmentRef = attachmentRef;
  }
  if (node.props['label'] === 'Draft with a file mention') {
    control.onKiSuggest = ({ trigger, query, respond }) => {
      respond(trigger === '@' && report.label.startsWith(query.toLowerCase()) ? [report] : []);
    };
  }
  if (node.props['status'] === 'streaming') {
    control.status = stopped ? 'idle' : 'streaming';
    control.onKiStop = () => setStopped(true);
  }
  return (
    <>
      {paint({ ...node, props: { ...node.props, ...control } }, 0)}
      {submission && <GalleryText>{copy.submitted(submission)}</GalleryText>}
    </>
  );
}

function TranscriptExample({ node }: { readonly node: FixtureNode }) {
  const [currentTime, setCurrentTime] = useState(4);
  return nativeExample(node, 0, {
    currentTime,
    onKiSeek: ({ time }: { time: number }) => setCurrentTime(time),
    writeClipboard,
  });
}

function ExampleContent({ node }: { readonly node: FixtureNode }) {
  const feedback = use(ActionFeedback);
  const { tokens } = useKimenTheme();
  switch (node.state?.demo) {
    case 'alert-actions':
    case 'passive-alert':
      return <AlertDeviceExample node={node} />;
    case 'programmatic-open':
      return <ProgrammaticOpenExample node={node} />;
    case 'traversal':
    case 'toggle-toolbar':
      return <TraversalExample node={node} />;
    case 'chip-removal':
      return <ChipRemovalExample node={node} />;
    case 'scrollback':
      return <ScrollbackExample node={node} />;
    case 'shipping-form':
      return <ShippingFormExample node={node} />;
  }
  if (
    (node.tag === 'ki-wizard-step' && node.props['active'] === false) ||
    (node.tag === 'ki-select' && node.props['disabled'] === true)
  )
    return <RevealableExample node={node} />;
  if (node.state?.demo === 'loading') return <LoadingExample node={node} />;
  if (node.tag === 'ki-mobile-nav' || node.state?.demo === 'routing')
    return <RoutingExample node={node} />;
  if (node.tag === 'ki-dialog' || node.tag === 'ki-drawer') return <OverlayExample node={node} />;
  if (node.tag === 'ki-popover' && node.props['label'] === 'Incident filters')
    return <FilterPopover node={node} />;
  if (node.tag === 'ki-menu') return <MenuExample node={node} />;
  if (node.tag === 'ki-popover') return <PopoverExample node={node} />;
  if (
    node.tag === 'ki-form' &&
    node.children.some((child) => typeof child !== 'string' && child.fieldName !== undefined)
  )
    return <AuthoredFormExample node={node} />;
  if (node.tag === 'ki-qr' && typeof node.props['value'] === 'string') {
    const payload = node.props['value'];
    return (
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: tokens['ki-layout-spacing-md'],
        }}
      >
        {nativeExample(node, 0)}
        {nativeExample(
          { tag: 'ki-link', props: { href: payload }, slots: {}, children: [payload] },
          1,
        )}
      </View>
    );
  }
  if (node.tag === 'ki-card') return <CardExample node={node} />;
  if (node.tag === 'ki-skeleton') return <SkeletonExample node={node} />;
  if (node.tag === 'ki-status') return <StatusExample node={node} />;
  if (node.tag === 'ki-progress') return <ProgressExample node={node} />;
  if (node.tag === 'ki-prompt-input') return <ComposerExample node={node} />;
  if (node.tag === 'ki-transcript' && node.props['segments'])
    return <TranscriptExample node={node} />;
  if (node.tag === 'ki-plan') {
    const heading = String(node.props['heading'] ?? '');
    return nativeExample(node, 0, {
      onKiPlanApprove: () => feedback?.(`Approve ${heading}`),
      onKiPlanEdit: () => feedback?.(`Edit ${heading}`),
      onKiPlanReject: () => feedback?.(`Reject ${heading}`),
    });
  }
  return <>{paint(node, 0)}</>;
}

function SkeletonExample({ node }: { readonly node: FixtureNode }) {
  return (
    <View accessible accessibilityLabel={copy.loadingRegion} accessibilityState={{ busy: true }}>
      {nativeExample(node, 0)}
    </View>
  );
}

function StatusExample({ node }: { readonly node: FixtureNode }) {
  const { tokens } = useKimenTheme();
  const state = node.state?.title ?? String(node.props['label'] ?? 'Offline');
  const dot = nativeExample(node, 0);
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: tokens['ki-layout-spacing-md'] }}
    >
      {node.props['ring'] ? <KiAvatar initials="S" label={copy.service} status={dot} /> : dot}
      {!node.props['label'] && <GalleryText>{state}</GalleryText>}
    </View>
  );
}

function ProgressExample({ node }: { readonly node: FixtureNode }) {
  const { tokens } = useKimenTheme();
  const label = String(node.props['label']);
  const max = Number(node.props['max'] ?? 100);
  const value = Number(node.props['value'] ?? 0);
  return (
    <View style={{ gap: tokens['ki-layout-spacing-sm'] }}>
      <GalleryText>
        {node.props['indeterminate'] ? label : copy.progressValue(label, value, max)}
      </GalleryText>
      {nativeExample(node, 0)}
    </View>
  );
}

function CardExample({ node }: { readonly node: FixtureNode }) {
  const feedback = use(ActionFeedback);
  const { tokens, typography, boldText } = useKimenTheme();
  const label = node.slots['header']
    ?.flatMap((item) =>
      typeof item === 'string'
        ? [item]
        : item.children.filter((child) => typeof child === 'string'),
    )
    .join(' ');
  const heading = node.slots['header']?.[0];
  const generated = node.props['href'] !== undefined || node.props['interactive'] === true;
  const headingStyle = typography[generated ? 'title-1' : 'title-2'];
  const media = node.slots['media']?.[0];
  return nativeExample(node, 0, {
    ...(generated && label ? { accessibilityLabel: label } : {}),
    ...(typeof heading !== 'string' && heading?.tag === 'heading' && label
      ? {
          header: (
            <Text
              accessibilityRole="header"
              allowFontScaling
              style={{
                ...headingStyle,
                color: tokens['ki-text-high-em'],
                fontWeight: boldText
                  ? tokens['ki-typography-weight-body-bold']
                  : tokens['ki-typography-weight-body-semibold'],
              }}
            >
              {label}
            </Text>
          ),
        }
      : {}),
    ...(typeof media !== 'string' &&
    media?.tag === 'image' &&
    media.props['uri'] === 'metro-asset:hills'
      ? {
          media: (
            <Image
              source={hills}
              resizeMode="cover"
              style={{ maxHeight: tokens['ki-layout-spacing-22xl'] }}
              accessible
              accessibilityRole="image"
              accessibilityLabel={String(media.props['label'])}
            />
          ),
        }
      : {}),
    onKiActivate: () => feedback?.(label ?? node.tag),
  });
}

function fixtureLabel(node: FixtureNode): string {
  const text = node.children
    .filter((child) => typeof child === 'string')
    .join(' ')
    .trim();
  return String(node.props['label'] ?? (text || node.tag));
}

const authoredClicks = new Set(['ki-button', 'ki-icon-button', 'ki-fab', 'ki-menu-item']);

function bindFixtureActions(node: FixtureNode, feedback: (label: string) => void): FixtureNode {
  const bind = (child: Fixture) =>
    typeof child === 'string' ? child : bindFixtureActions(child, feedback);
  // Automation, including the Expo MCP tools, finds each example by its tag.
  let props = Object.hasOwn(components, node.tag)
    ? { testID: node.tag, ...node.props }
    : node.props;
  if (!props['href'] && !props['onClick'] && authoredClicks.has(node.tag)) {
    props = { ...props, onClick: () => feedback(fixtureLabel(node)) };
  }
  if (node.tag === 'ki-fab-menu-item' && !props['href']) {
    props = { ...props, onKiSelect: () => feedback(fixtureLabel(node)) };
  }
  if (node.tag === 'ki-fab-menu') {
    const handler: KiFabMenuProps['onKiSelect'] = ({ value }) => {
      const item = node.children.find(
        (child): child is FixtureNode =>
          typeof child !== 'string' && (child.props['value'] ?? fixtureLabel(child)) === value,
      );
      feedback(item ? fixtureLabel(item) : value);
    };
    props = { ...props, onKiSelect: handler };
  }
  return {
    ...node,
    props,
    children: node.children.map(bind),
    slots: Object.fromEntries(
      Object.entries(node.slots).map(([name, slot]) => [name, slot.map(bind)]),
    ),
  };
}

export function Example({ node }: { readonly node: FixtureNode }) {
  const theme = useKimenTheme();
  const [feedback, setFeedback] = useState('');
  const prepared = useMemo(
    () => bindFixtureActions(node, (label) => setFeedback(copy.activated(label))),
    [node],
  );
  const counterRing = [...fixtureNodes(node)].some((item) => item.tag === 'ki-counter')
    ? { 'ki-counter-ring': theme.tokens['ki-card-bg'] ?? theme.tokens['ki-surface-base'] }
    : undefined;
  const themeOverrides =
    counterRing || node.tokenOverrides ? { ...counterRing, ...node.tokenOverrides } : undefined;
  return (
    <KimenThemeProvider
      theme={() => theme}
      {...(themeOverrides === undefined ? {} : { tokens: themeOverrides })}
      onNavigate={(href) => setFeedback(copy.openedRoute(href))}
    >
      <ActionFeedback value={(label) => setFeedback(copy.activated(label))}>
        <ExampleContent node={prepared} />
        {feedback && (
          <View accessibilityLiveRegion="polite">
            <GalleryText>{feedback}</GalleryText>
          </View>
        )}
      </ActionFeedback>
    </KimenThemeProvider>
  );
}
