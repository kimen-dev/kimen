import { useKimenTheme } from '@kimen/react-native/theme';
import { useEffect, useState } from 'react';
import { BackHandler, FlatList, Platform, StatusBar, TextInput, View } from 'react-native';
import generatedPages from '../generated/pages.json';
import { themes } from '../generated/registry';
import { Example } from './Example';
import { Presentation } from './Presentation';
import { Action, AppearanceControls, GalleryText, useGalleryFocus } from './controls';
import { baselineChecks, copy } from './copy';
import type { Appearance, Page } from './model';
import { initialAppearance, visiblePages } from './model';

// The manifest and the projection script validate all generated routes.
export const pages = generatedPages as readonly Page[];

const checksFor = (page: Page) => [...baselineChecks(Platform.OS === 'ios'), ...page.checks];

export function ComponentPage({
  page,
  active,
  setActive,
  renderExample = true,
}: {
  readonly page: Page;
  readonly active: number;
  readonly setActive: (index: number) => void;
  readonly renderExample?: boolean;
}) {
  const { direction, tokens } = useKimenTheme();
  const gap = tokens['ki-layout-spacing-md'];
  const example = page.examples[active];
  if (!example) throw new Error(`Missing example ${active} for ${page.tag}`);
  const bounded = page.tag === 'ki-conversation';
  return (
    <View testID={`page:${page.tag}`} style={{ gap, flex: bounded ? 1 : undefined }}>
      <GalleryText heading>{page.tag}</GalleryText>
      {page.examples.length > 1 && (
        <View style={{ gap }}>
          <GalleryText>{copy.state(active, page.examples.length)}</GalleryText>
          {page.states[active]?.description && (
            <GalleryText>{page.states[active].description}</GalleryText>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            <Action
              label={copy.previous}
              disabled={active === 0}
              onPress={() => setActive(active - 1)}
            />
            <Action
              label={copy.next}
              disabled={active === page.examples.length - 1}
              onPress={() => setActive(active + 1)}
            />
          </View>
        </View>
      )}
      {example.direction && example.direction !== direction && (
        <GalleryText>{copy.fixtureDirection(example.direction)}</GalleryText>
      )}
      {renderExample && (
        <View
          testID={`example:${page.tag}`}
          style={{
            flex: bounded ? 1 : undefined,
            backgroundColor: tokens['ki-card-bg'],
            borderRadius: tokens['ki-card-radius'],
            padding: gap,
          }}
        >
          <Example key={active} node={example} />
        </View>
      )}
    </View>
  );
}

function DeviceChecklist({
  page,
  done,
  toggle,
  openState,
}: {
  readonly page: Page;
  readonly done: ReadonlySet<string>;
  readonly toggle: (id: string) => void;
  readonly openState: (index: number) => void;
}) {
  const { tokens } = useKimenTheme();
  const checks = checksFor(page);
  return (
    <View style={{ gap: tokens['ki-layout-spacing-md'] }}>
      <GalleryText heading>{page.tag}</GalleryText>
      <GalleryText heading>{copy.checklist}</GalleryText>
      <GalleryText>{copy.checkDescription}</GalleryText>
      <GalleryText>{copy.completion(done.size, checks.length)}</GalleryText>
      {checks.map(({ id, outcome, states }) => (
        <View key={id} style={{ gap: tokens['ki-layout-spacing-sm'] }}>
          <Action
            role="checkbox"
            label={id.includes(' ') ? `${id}. ${outcome}` : outcome}
            checked={done.has(id)}
            onPress={() => toggle(id)}
          />
          {page.states.map(({ id: state, title }, index) =>
            states?.includes(state) ? (
              <Action
                key={state}
                label={copy.openCheckState(id, title)}
                onPress={() => openState(index)}
              />
            ) : null,
          )}
        </View>
      ))}
    </View>
  );
}

const unchecked = new Set<string>();
function defaultTheme() {
  const theme = themes[0];
  if (!theme) throw new Error('The native gallery needs at least one theme');
  return theme;
}
const availableTheme = defaultTheme();

export function Gallery() {
  const [settings, setSettings] = useState(() => initialAppearance(availableTheme.id));
  const theme = themes.find(({ id }) => id === settings.themeId) ?? availableTheme;
  return (
    <Presentation theme={theme} settings={settings}>
      <GalleryRoutes
        settings={settings}
        update={(next) => setSettings((current) => ({ ...current, ...next }))}
      />
    </Presentation>
  );
}

function GalleryRoutes({
  settings,
  update,
}: {
  readonly settings: Appearance;
  readonly update: (next: Partial<Appearance>) => void;
}) {
  const { direction, tokens, typography } = useKimenTheme();
  const searchFocus = useGalleryFocus();
  const [query, setQuery] = useState('');
  const [route, setRoute] = useState<{ page: Page; active: number }>();
  const page = route?.page;
  const [checklist, setChecklist] = useState(false);
  const windowExample =
    route && !checklist && route.page.tag === 'ki-toaster'
      ? route.page.examples[route.active]
      : undefined;
  const [showSettings, setShowSettings] = useState(false);
  const [completion, setCompletion] = useState<ReadonlyMap<Page['tag'], ReadonlySet<string>>>(
    () => new Map(),
  );
  const gap = tokens['ki-layout-spacing-md'];
  const padding = tokens['ki-layout-spacing-lg'];
  const done = page ? (completion.get(page.tag) ?? unchecked) : unchecked;
  const { fontSize, fontWeight, lineHeight } = typography['body-1'];

  function toggle(id: string) {
    if (!page) return;
    setCompletion((previous) => {
      const next = new Map(previous);
      const checks = new Set(next.get(page.tag));
      if (checks.has(id)) checks.delete(id);
      else checks.add(id);
      next.set(page.tag, checks);
      return next;
    });
  }

  useEffect(() => {
    if (!page) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (checklist) setChecklist(false);
      else setRoute(undefined);
      return true;
    });
    return () => back.remove();
  }, [page, checklist]);

  const controls = (
    <View style={{ gap }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {page && (
          <Action
            label={copy.index}
            onPress={() => {
              setChecklist(false);
              setRoute(undefined);
            }}
          />
        )}
        <Action
          label={copy.settings}
          expanded={showSettings}
          onPress={() => setShowSettings(!showSettings)}
        />
        {page && (
          <Action
            label={checklist ? copy.examples : copy.checklist}
            onPress={() => setChecklist(!checklist)}
          />
        )}
      </View>
      {showSettings && <AppearanceControls themes={themes} settings={settings} update={update} />}
    </View>
  );

  return (
    <View
      style={{
        flex: 1,
        direction,
        backgroundColor: tokens['ki-surface-base'],
        paddingBlockStart:
          Platform.OS === 'ios' ? tokens['ki-layout-spacing-21xl'] : StatusBar.currentHeight,
      }}
    >
      <StatusBar barStyle={settings.scheme === 'dark' ? 'light-content' : 'dark-content'} />
      {route && !checklist && route.page.tag === 'ki-conversation' ? (
        <View style={{ flex: 1, gap, padding }}>
          {showSettings ? <FlatList data={[]} ListHeaderComponent={controls} /> : controls}
          <ComponentPage
            page={route.page}
            active={route.active}
            setActive={(active) => setRoute({ page: route.page, active })}
          />
        </View>
      ) : route ? (
        <FlatList
          key={route.page.tag}
          data={[route.page]}
          keyExtractor={({ tag }) => tag}
          ListHeaderComponent={controls}
          contentContainerStyle={{
            gap,
            padding,
            paddingBlockEnd: tokens['ki-layout-spacing-21xl'],
          }}
          renderItem={({ item }) =>
            checklist ? (
              <DeviceChecklist
                page={item}
                done={done}
                toggle={toggle}
                openState={(active) => {
                  setRoute({ page: item, active });
                  setChecklist(false);
                }}
              />
            ) : (
              <ComponentPage
                page={item}
                active={route.active}
                renderExample={!windowExample}
                setActive={(active) => setRoute({ page: item, active })}
              />
            )
          }
        />
      ) : (
        <FlatList
          data={visiblePages(pages, query)}
          keyExtractor={({ tag }) => tag}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap,
            padding,
            paddingBlockEnd: tokens['ki-layout-spacing-21xl'],
          }}
          ListHeaderComponent={
            <View style={{ gap }}>
              <GalleryText heading>{copy.index}</GalleryText>
              {controls}
              <TextInput
                accessibilityRole="search"
                accessibilityLabel={copy.search}
                allowFontScaling
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setQuery}
                onFocus={searchFocus.focus}
                onBlur={searchFocus.blur}
                placeholder={copy.search}
                placeholderTextColor={tokens['ki-text-med-em']}
                keyboardAppearance={settings.scheme}
                selectionColor={tokens['ki-focus-ring-color']}
                cursorColor={tokens['ki-focus-ring-color']}
                style={{
                  minHeight: tokens['ki-button-lg-height'],
                  color: tokens['ki-text-high-em'],
                  backgroundColor: tokens['ki-input-rest-bg'],
                  borderColor: tokens['ki-outline-control'],
                  borderWidth: tokens['ki-layout-border-width'],
                  borderRadius: tokens['ki-input-radius'],
                  paddingInline: padding,
                  fontSize,
                  fontWeight,
                  // UIKit pins a single-line value to the bottom edge when lineHeight is set.
                  ...(Platform.OS !== 'ios' && { lineHeight }),
                  ...searchFocus.outline,
                }}
                value={query}
              />
            </View>
          }
          ListEmptyComponent={<GalleryText>{copy.noMatches}</GalleryText>}
          renderItem={({ item }) => (
            <Action label={item.tag} onPress={() => setRoute({ page: item, active: 0 })} />
          )}
        />
      )}
      {windowExample && route && (
        <View
          testID="example:ki-toaster"
          pointerEvents="box-none"
          style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 }}
        >
          <Example key={route.active} node={windowExample} />
        </View>
      )}
    </View>
  );
}
