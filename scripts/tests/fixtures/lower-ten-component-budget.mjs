import { registerHooks } from 'node:module';

registerHooks({
  load(url, context, next) {
    const result = next(url, context);
    if (!url.endsWith('/scripts/lib/bundle-size-budget.mjs')) return result;

    const source = result.source.toString();
    const changed = source.replaceAll(
      '  validateBudgets(limits);\n',
      '  limits.tokenSheets.tenComponentPage = 1;\n  validateBudgets(limits);\n',
    );
    if (changed === source) throw new Error('The ceiling probe did not modify the budget');
    return { ...result, source: changed };
  },
});
