import { KiButton } from '@kimen/react/ki-button';
import { KiSkeleton } from '@kimen/react/ki-skeleton';

export function LoadingStatus({ loading, saving }: { loading: boolean; saving: boolean }) {
  return (
    <div lang="es">
      <section aria-label="Carga de resultados">
        <p role="status">{loading ? 'Cargando resultados' : ''}</p>
        {loading && (
          <>
            <KiSkeleton shape="circle" size="var(--ki-space-5xl)" />
            <KiSkeleton shape="text" lines={2} />
          </>
        )}
      </section>
      <KiButton type="button" loading={saving} loadingLabel="Guardando">
        Guardar
      </KiButton>
    </div>
  );
}
