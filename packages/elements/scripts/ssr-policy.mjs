// The approved Brotli allowance for the shared hydration-ready browser runtime.
export const SSR_CLIENT_BROTLI_ALLOWANCE = 3075;

export const htmlGrowthCeiling = (bytes) => Math.floor(bytes * 1.05);

export function referenceRouteHtmlBaseline(route) {
  if (
    route?.status !== 'final' ||
    [route.dsd, route.scoped, route.delivery].some(
      (variant) => !Array.isArray(variant?.diagnostics) || variant.diagnostics.length > 0,
    )
  ) {
    throw new Error('The reference route HTML baseline must be final and diagnostic-free');
  }
  for (const encoding of ['raw', 'gzip', 'brotli']) {
    const bytes = route.delivery.bytes?.[encoding];
    if (!Number.isSafeInteger(bytes) || bytes <= 0) {
      throw new Error(`The reference route HTML baseline is missing valid ${encoding} bytes`);
    }
  }
  return route.delivery.bytes;
}
