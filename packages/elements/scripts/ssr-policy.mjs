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

export function enforcePairedClientBudget(client) {
  for (const entry of ['standaloneRuntime', 'referenceRoute']) {
    const before = client?.[entry]?.withoutHydrate?.brotli;
    const after = client?.[entry]?.withHydrate?.brotli;
    if (
      !Number.isSafeInteger(before) ||
      before <= 0 ||
      !Number.isSafeInteger(after) ||
      after <= 0
    ) {
      throw new Error(`Paired client ${entry} is missing Brotli measurements`);
    }
    const increase = after - before;
    if (increase > SSR_CLIENT_BROTLI_ALLOWANCE) {
      throw new Error(
        `Paired client ${entry} grew by ${increase} B Brotli, ceiling ${SSR_CLIENT_BROTLI_ALLOWANCE} B`,
      );
    }
  }
}
