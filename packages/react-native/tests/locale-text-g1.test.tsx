// @native:ki-breadcrumb
// @native:ki-calendar
// @native:ki-carousel
// @native:ki-chart
// @native:ki-checkpoint
// @native:ki-chip
// @native:ki-chip-group
// @spec:322-built-in-text-locales
import { afterEach, expect, it } from '@jest/globals';
import { KiBreadcrumb } from '@kimen/react-native/ki-breadcrumb';
import { KiBreadcrumbItem } from '@kimen/react-native/ki-breadcrumb-item';
import { KiCalendar } from '@kimen/react-native/ki-calendar';
import { KiCarousel } from '@kimen/react-native/ki-carousel';
import { KiCarouselItem } from '@kimen/react-native/ki-carousel-item';
import { KiChart } from '@kimen/react-native/ki-chart';
import type { KiChartProps } from '@kimen/react-native/ki-chart';
import { KiCheckpoint } from '@kimen/react-native/ki-checkpoint';
import { KiChip } from '@kimen/react-native/ki-chip';
import { KiChipGroup } from '@kimen/react-native/ki-chip-group';
import { setLocale } from '@kimen/react-native/locale';
import { tokens as breadcrumb } from '@kimen/react-native/theme/onmars/ki-breadcrumb';
import { tokens as calendar } from '@kimen/react-native/theme/onmars/ki-calendar';
import { tokens as carousel } from '@kimen/react-native/theme/onmars/ki-carousel';
import { tokens as slide } from '@kimen/react-native/theme/onmars/ki-carousel-item';
import { tokens as chart } from '@kimen/react-native/theme/onmars/ki-chart';
import { tokens as checkpointTokens } from '@kimen/react-native/theme/onmars/ki-checkpoint';
import { tokens as chip } from '@kimen/react-native/theme/onmars/ki-chip';
import { tokens as chipGroup } from '@kimen/react-native/theme/onmars/ki-chip-group';
import { tokens as buttonTokens } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as iconTokens } from '@kimen/react-native/theme/onmars/ki-icon';
import { tokens as iconButtonTokens } from '@kimen/react-native/theme/onmars/ki-icon-button';
import { tokens as spinnerTokens } from '@kimen/react-native/theme/onmars/ki-spinner';
import { act, screen } from '@testing-library/react-native';
import { renderData } from './data-support.js';
import { renderNavigation } from './navigation-support.js';
import { action } from './overlay-support.js';
import { renderThemed } from './support.js';

// The Spanish pack registers when its module loads: nothing before the first
// scenario loads it, and every scenario here loads it on demand.
const loadSpanish = () => import('@kimen/react-native/locales/es');

afterEach(() => {
  setLocale(undefined);
});

const trail = (props: { label?: string } = {}) => (
  <KiBreadcrumb {...props}>
    <KiBreadcrumbItem href="/inicio">Inicio</KiBreadcrumbItem>
    <KiBreadcrumbItem href="/ajustes">Ajustes</KiBreadcrumbItem>
  </KiBreadcrumb>
);

const slides = (props: { nextLabel?: string } = {}) => (
  <KiCarousel label="Novedades" {...props}>
    <KiCarouselItem preview="Primera">Primera</KiCarouselItem>
    <KiCarouselItem preview="Segunda">Segunda</KiCarouselItem>
  </KiCarousel>
);

const sales: KiChartProps = {
  type: 'bar',
  heading: 'Ventas',
  description: 'Ventas por mes',
  x: { field: 'month', type: 'nominal' },
  y: { field: 'revenue', type: 'quantitative' },
  data: { rows: [{ month: 'Abril', revenue: 52 }] },
};

const checkpointGroups = [
  buttonTokens,
  iconTokens,
  iconButtonTokens,
  spinnerTokens,
  checkpointTokens,
];

const regions = ['Prioridad', 'Fecha'];
const chips = (reorderLabel?: string) => (
  <KiChipGroup reorderable type="input">
    {regions.map((name) => (
      <KiChip key={name} value={name} {...(reorderLabel ? { reorderLabel } : {})}>
        {name}
      </KiChip>
    ))}
  </KiChipGroup>
);

it('S2 names the breadcrumb in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(trail(), [breadcrumb]);
  expect(screen.getByLabelText('Ruta de navegación')).toBeOnTheScreen();
});

it('S4 keeps an explicit breadcrumb label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(trail({ label: 'Migas de pan' }), [breadcrumb]);
  expect(screen.getByLabelText('Migas de pan')).toBeOnTheScreen();
  expect(screen.queryByLabelText('Ruta de navegación')).toBeNull();
});

it('S2 names the calendar controls in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(<KiCalendar date="2026-11-18" locale="es-ES" />, [calendar]);
  expect(screen.getByRole('button', { name: 'Periodo siguiente' })).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Mes' })).toBeOnTheScreen();
});

it('S4 keeps an explicit calendar label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(<KiCalendar date="2026-11-18" locale="es-ES" nextLabel="Avanzar" />, [calendar]);
  expect(screen.getByRole('button', { name: 'Avanzar' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Periodo siguiente' })).toBeNull();
});

it('S2 names the carousel controls in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(slides(), [carousel, slide]);
  expect(action('Diapositiva siguiente')).toBeOnTheScreen();
  expect(screen.getByLabelText('Posición de la diapositiva, 1 de 2')).toBeOnTheScreen();
});

it('S4 keeps an explicit carousel label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderNavigation(slides({ nextLabel: 'Avanzar' }), [carousel, slide]);
  expect(action('Avanzar')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Diapositiva siguiente' })).toBeNull();
});

it('S2 names the chart data control in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(<KiChart {...sales} />, [chart]);
  expect(screen.getByRole('button', { name: 'Ver datos' })).toBeOnTheScreen();
});

it('S4 keeps an explicit chart label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderData(<KiChart {...sales} viewDataLabel="Mostrar tabla" />, [chart]);
  expect(screen.getByRole('button', { name: 'Mostrar tabla' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Ver datos' })).toBeNull();
});

it('S2 names the checkpoint action in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(
    <KiCheckpoint label="Antes de editar" time="14:02" checkpointId="c42" restorable />,
    { groups: checkpointGroups },
  );
  expect(screen.getByRole('button', { name: 'Restaurar' })).toBeOnTheScreen();
});

it('S4 keeps an explicit checkpoint label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(
    <KiCheckpoint
      label="Antes de editar"
      time="14:02"
      checkpointId="c42"
      restorable
      restoreLabel="Volver aquí"
    />,
    { groups: checkpointGroups },
  );
  expect(screen.getByRole('button', { name: 'Volver aquí' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Restaurar' })).toBeNull();
});

it('S2 names the chip removal in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(
    <KiChip type="input" removable>
      Europa
    </KiChip>,
    { groups: [chip] },
  );
  expect(screen.getByRole('button', { name: 'Quitar Europa' })).toBeOnTheScreen();
});

it('S4 keeps an explicit chip label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(
    <KiChip type="input" removable removeLabel="Eliminar">
      Europa
    </KiChip>,
    { groups: [chip] },
  );
  expect(screen.getByRole('button', { name: 'Eliminar Europa' })).toBeOnTheScreen();
});

it('S2 names the chip group grips in the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(chips(), { groups: [chip, chipGroup] });
  expect(screen.getByRole('button', { name: 'Mover Prioridad' })).toBeOnTheScreen();
});

it('S4 keeps an explicit grip label over the page locale', async () => {
  await loadSpanish();
  setLocale('es');
  await renderThemed(chips('Arrastrar'), { groups: [chip, chipGroup] });
  expect(screen.getByRole('button', { name: 'Arrastrar Prioridad' })).toBeOnTheScreen();
});

it('S6 updates a mounted carousel when the page locale changes', async () => {
  await loadSpanish();
  await renderNavigation(slides(), [carousel, slide]);
  expect(action('Next slide')).toBeOnTheScreen();
  await act(() => {
    setLocale('es');
  });
  expect(action('Diapositiva siguiente')).toBeOnTheScreen();
});
