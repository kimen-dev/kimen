// @native:ki-meter
// @native:ki-mobile-nav
// @native:ki-mobile-nav-item
// @native:ki-notification-center
// @native:ki-number-input
// @native:ki-pagination
// @native:ki-plan
// @native:ki-plan-step
// @native:ki-prompt-input
// @native:ki-rating
// @native:ki-reasoning
// @native:ki-search
// @native:ki-show-more
// @native:ki-sources
// @native:ki-stat
// @spec:322-built-in-text-locales
import { afterEach, expect, it } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';

import { KiMeter } from '@kimen/react-native/ki-meter';
import { KiMobileNav } from '@kimen/react-native/ki-mobile-nav';
import { KiMobileNavItem } from '@kimen/react-native/ki-mobile-nav-item';
import { KiNotificationCenter } from '@kimen/react-native/ki-notification-center';
import { KiNumberInput } from '@kimen/react-native/ki-number-input';
import { KiPagination } from '@kimen/react-native/ki-pagination';
import { KiPlan } from '@kimen/react-native/ki-plan';
import { KiPlanStep } from '@kimen/react-native/ki-plan-step';
import { KiPromptInput } from '@kimen/react-native/ki-prompt-input';
import { KiRating } from '@kimen/react-native/ki-rating';
import { KiReasoning } from '@kimen/react-native/ki-reasoning';
import { KiSearch } from '@kimen/react-native/ki-search';
import { KiShowMore } from '@kimen/react-native/ki-show-more';
import { KiSource } from '@kimen/react-native/ki-source';
import { KiSources } from '@kimen/react-native/ki-sources';
import { KiStat } from '@kimen/react-native/ki-stat';
import { setLocale } from '@kimen/react-native/locale';
import { tokens as formTokens } from '@kimen/react-native/theme/onmars/ki-form';
import { tokens as meterTokens } from '@kimen/react-native/theme/onmars/ki-meter';
import { tokens as mobileNavTokens } from '@kimen/react-native/theme/onmars/ki-mobile-nav';
import { tokens as mobileNavItemTokens } from '@kimen/react-native/theme/onmars/ki-mobile-nav-item';
import { tokens as counterTokens } from '@kimen/react-native/theme/onmars/ki-counter';
import { tokens as numberTokens } from '@kimen/react-native/theme/onmars/ki-number-input';
import { tokens as paginationTokens } from '@kimen/react-native/theme/onmars/ki-pagination';
import { tokens as badgeTokens } from '@kimen/react-native/theme/onmars/ki-badge';
import { tokens as planTokens } from '@kimen/react-native/theme/onmars/ki-plan';
import { tokens as planStepTokens } from '@kimen/react-native/theme/onmars/ki-plan-step';
import { tokens as promptTokens } from '@kimen/react-native/theme/onmars/ki-prompt-input';
import { tokens as ratingTokens } from '@kimen/react-native/theme/onmars/ki-rating';
import { tokens as reasoningTokens } from '@kimen/react-native/theme/onmars/ki-reasoning';
import { tokens as searchTokens } from '@kimen/react-native/theme/onmars/ki-search';
import { tokens as statTokens } from '@kimen/react-native/theme/onmars/ki-stat';
import { tokens as buttonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as iconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { compositeTests } from './composite-support.js';
import { renderData } from './data-support.js';
import { renderFields } from './fields-support.js';
import { renderNavigation } from './navigation-support.js';
import { action, first, hosts } from './overlay-support.js';
import { renderThemed } from './support.js';
import { themeGroups } from './theme-support.js';

// The Spanish pack registers when its module loads. Each scenario loads it on
// demand and the page locale is cleared after it.
const loadSpanish = () => import('@kimen/react-native/locales/es');

afterEach(() => {
  setLocale(undefined);
});

const visual = { includeHiddenElements: true };
const feed = [{ id: 'release', title: 'Notas de la versión', read: false }];
const sourceGroups = themeGroups(
  'onmars',
  'ki-button',
  'ki-icon',
  'ki-icon-button',
  'ki-spinner',
  'ki-sources',
  'ki-source',
);
const planGroups = {
  groups: [
    buttonTokens,
    iconTokens,
    iconButtonTokens,
    spinnerTokens,
    badgeTokens,
    planTokens,
    planStepTokens,
  ],
};
const reasoningGroups = {
  groups: [buttonTokens, iconTokens, iconButtonTokens, spinnerTokens, reasoningTokens],
};
const { renderOverlay: renderShowMore } = compositeTests('ki-show-more');
const { renderOverlay: renderFeed } = compositeTests('ki-notification-center');

const long = 'Una línea corta que se reparte en varias líneas de un teléfono estrecho.';
const lines = (count: number) => ({
  nativeEvent: { lines: Array.from({ length: count }, () => ({})) },
});

async function renderShowMoreFolded(moreLabel?: string) {
  await renderShowMore(
    <KiShowMore {...(moreLabel === undefined ? {} : { moreLabel })}>{long}</KiShowMore>,
  );
  const measure = first(
    hosts('Text').filter((node) => typeof node.props.onTextLayout === 'function'),
  );
  await fireEvent(measure, 'textLayout', lines(5));
}

async function renderPagination(pageLabel?: string) {
  await renderData(
    <KiPagination page={5} pages={12} {...(pageLabel === undefined ? {} : { pageLabel })} />,
    [paginationTokens],
  );
  const nav = first(hosts('View').filter(({ props }) => props.role === 'navigation'));
  await fireEvent(nav, 'layout', { nativeEvent: { layout: { width: 480 } } });
}

const scenes = [
  {
    name: 'ki-meter',
    render: (label?: string) =>
      renderData(
        <KiMeter
          label="Latencia"
          max={600}
          value={380}
          target={450}
          variant="bullet"
          unit="ms"
          {...(label === undefined ? {} : { targetLabel: label })}
        />,
        [meterTokens],
      ),
    spanish: () => screen.getByText('Objetivo: 450 ms', visual),
    explicit: 'Meta',
    overridden: () => screen.getByText('Meta: 450 ms', visual),
  },
  {
    name: 'ki-mobile-nav',
    render: (label?: string) =>
      renderNavigation(
        <KiMobileNav {...(label === undefined ? {} : { label })}>
          <KiMobileNavItem iconName="circle" href="/inicio">
            Inicio
          </KiMobileNavItem>
        </KiMobileNav>,
        [mobileNavTokens, mobileNavItemTokens],
      ),
    spanish: () => screen.getByLabelText('Principal'),
    explicit: 'Menú',
    overridden: () => screen.getByLabelText('Menú'),
  },
  {
    name: 'ki-mobile-nav-item',
    render: (label?: string) =>
      renderNavigation(
        <KiMobileNav>
          <KiMobileNavItem
            iconName="circle"
            href="/avisos"
            count={3}
            {...(label === undefined ? {} : { countLabel: label })}
          >
            Avisos
          </KiMobileNavItem>
        </KiMobileNav>,
        [mobileNavTokens, mobileNavItemTokens, counterTokens],
      ),
    spanish: () => {
      expect(screen.getByRole('tab').props.accessibilityValue).toEqual({
        text: '3 nuevos',
      });
    },
    explicit: '{count} sin leer',
    overridden: () => {
      expect(screen.getByRole('tab').props.accessibilityValue).toEqual({
        text: '3 sin leer',
      });
    },
  },
  {
    name: 'ki-notification-center',
    render: (label?: string) =>
      renderFeed(
        <KiNotificationCenter
          open
          items={feed}
          {...(label === undefined ? {} : { markAllLabel: label })}
        />,
      ),
    spanish: () => action('Marcar todo como leído'),
    explicit: 'Leer todo',
    overridden: () => action('Leer todo'),
  },
  {
    name: 'ki-number-input',
    render: (label?: string) =>
      renderFields(
        <KiNumberInput
          label="Plazas"
          value={3}
          steppers
          {...(label === undefined ? {} : { decreaseLabel: label })}
        />,
        [numberTokens],
      ),
    spanish: () => screen.getByRole('button', { name: 'Reducir Plazas' }),
    explicit: 'Menos {label}',
    overridden: () => screen.getByRole('button', { name: 'Menos Plazas' }),
  },
  {
    name: 'ki-pagination',
    render: renderPagination,
    spanish: () => screen.getByRole('button', { name: 'Página 6' }),
    explicit: 'Resultados {page}',
    overridden: () => screen.getByRole('button', { name: 'Resultados 6' }),
  },
  {
    name: 'ki-plan',
    render: (label?: string) =>
      renderThemed(
        <KiPlan
          heading="Migración"
          steps={[
            { text: 'Leer', state: 'done' },
            { text: 'Trazar', state: 'pending' },
          ]}
          {...(label === undefined ? {} : { countLabel: label })}
        />,
        planGroups,
      ),
    spanish: () => screen.getByText('1 de 2 hechos'),
    explicit: '{done}/{total} listos',
    overridden: () => screen.getByText('1/2 listos'),
  },
  {
    name: 'ki-plan-step',
    render: (label?: string) =>
      renderThemed(
        <KiPlanStep
          text={undefined}
          state="failed"
          {...(label === undefined ? {} : { failedLabel: label })}
        >
          Leer
        </KiPlanStep>,
        planGroups,
      ),
    spanish: () => screen.getByText('Fallido'),
    explicit: 'Roto',
    overridden: () => screen.getByText('Roto'),
  },
  {
    name: 'ki-prompt-input',
    render: (label?: string) =>
      renderNavigation(
        <KiPromptInput label="Mensaje" {...(label === undefined ? {} : { sendLabel: label })} />,
        [promptTokens, formTokens],
      ),
    spanish: () => action('Enviar'),
    explicit: 'Mandar',
    overridden: () => action('Mandar'),
  },
  {
    name: 'ki-rating',
    render: (label?: string) =>
      renderThemed(
        <KiRating
          label="Calidad"
          value={2}
          max={3}
          {...(label === undefined ? {} : { scoreLabel: label })}
        />,
        { groups: [ratingTokens] },
      ),
    spanish: () => {
      expect(screen.getByRole('adjustable', { name: 'Calidad' }).props.accessibilityValue).toEqual({
        min: 0,
        max: 3,
        now: 2,
        text: '2 de 3',
      });
    },
    explicit: '{value}/{max}',
    overridden: () => {
      expect(screen.getByRole('adjustable', { name: 'Calidad' }).props.accessibilityValue).toEqual({
        min: 0,
        max: 3,
        now: 2,
        text: '2/3',
      });
    },
  },
  {
    name: 'ki-reasoning',
    render: (label?: string) =>
      renderThemed(
        <KiReasoning status="thinking" {...(label === undefined ? {} : { thinkingLabel: label })}>
          Paso
        </KiReasoning>,
        reasoningGroups,
      ),
    spanish: () => screen.getByText('Pensando…'),
    explicit: 'Razonando…',
    overridden: () => screen.getByText('Razonando…'),
  },
  {
    name: 'ki-search',
    render: (label?: string) =>
      renderThemed(<KiSearch {...(label === undefined ? {} : { label })} />, {
        groups: [searchTokens],
      }),
    spanish: () => screen.getByRole('searchbox', { name: 'Buscar' }),
    explicit: 'Buscar ciudad',
    overridden: () => screen.getByRole('searchbox', { name: 'Buscar ciudad' }),
  },
  {
    name: 'ki-show-more',
    render: renderShowMoreFolded,
    spanish: () => action('Mostrar más'),
    explicit: 'Ver más',
    overridden: () => action('Ver más'),
  },
  {
    name: 'ki-sources',
    render: (label?: string) =>
      renderThemed(
        <KiSources open {...(label === undefined ? {} : { sourceCountLabel: label })}>
          <KiSource href="https://example.com/a" sourceTitle="Fuente A" />
        </KiSources>,
        { groups: sourceGroups },
      ),
    spanish: () => screen.getByText('1 fuente'),
    explicit: '{count} referencia',
    overridden: () => screen.getByText('1 referencia'),
  },
  {
    name: 'ki-stat',
    render: (label?: string) =>
      renderThemed(
        <KiStat
          label="Latencia"
          value={12}
          unit="ms"
          delta={-3}
          deltaLabel="frente a ayer"
          {...(label === undefined ? {} : { downLabel: label })}
        />,
        { groups: [statTokens] },
      ),
    spanish: () => screen.getByLabelText('Latencia, 12 ms, bajada 3 ms frente a ayer'),
    explicit: 'a la baja',
    overridden: () => screen.getByLabelText('Latencia, 12 ms, a la baja 3 ms frente a ayer'),
  },
] as const;

it.each(scenes)('S11 S2 names the built-in text of $name in the page locale', async (scene) => {
  await loadSpanish();
  setLocale('es');
  await scene.render();
  const found = scene.spanish();
  if (found !== undefined) expect(found).toBeOnTheScreen();
});

it.each(scenes)('S4 keeps an explicit prop of $name over the page locale', async (scene) => {
  await loadSpanish();
  setLocale('es');
  await scene.render(scene.explicit);
  const found = scene.overridden();
  if (found !== undefined) expect(found).toBeOnTheScreen();
});
