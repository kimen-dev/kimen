import { KiButton } from '@kimen/react/ki-button';
import { KiSkeleton } from '@kimen/react/ki-skeleton';

export function LoadingStatus({ loading, saving }: { loading: boolean; saving: boolean }) {
  return (
    <div lang="es">
      <div data-testid="catalog-loading">
        <p role="status">{loading ? 'Cargando resultados' : ''}</p>
        <section aria-label="Resultados" aria-busy={loading}>
          {loading && (
            <>
              <KiSkeleton shape="circle" size="var(--ki-space-5xl)" />
              <KiSkeleton shape="text" lines={2} />
            </>
          )}
        </section>
      </div>
      <KiButton type="button" loading={saving} loadingLabel="Guardando">
        Guardar
      </KiButton>
    </div>
  );
}
