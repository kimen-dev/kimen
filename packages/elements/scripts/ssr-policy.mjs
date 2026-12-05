// The approved Brotli allowance for the bundled route and component entries.
export const SSR_CLIENT_BROTLI_ALLOWANCE = 3075;

const pairedClientBrotliCeilings = {
  // NJ1's standalone runtime grows from 7,451 to 10,579 B in the pinned paired
  // build. Keep 64 B above that measured hydration overhead, as in the bundle budgets.
  standaloneRuntime: 3_192,
  referenceRoute: SSR_CLIENT_BROTLI_ALLOWANCE,
};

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
  for (const [entry, ceiling] of Object.entries(pairedClientBrotliCeilings)) {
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
    if (increase > ceiling) {
      throw new Error(`Paired client ${entry} grew by ${increase} B Brotli, ceiling ${ceiling} B`);
    }
  }
}
