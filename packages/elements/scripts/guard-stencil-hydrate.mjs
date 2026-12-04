import { isStencilHydrateRuntime } from './stencil-client-runtime.mjs';

export const guardStencilHydrate = {
  name: 'kimen-guard-stencil-hydrate',
  transform(code, id) {
    if (!isStencilHydrateRuntime(id)) return null;
    // Keep diagnostics scoped to Stencil's current render window. A process
    // listener would swallow unrelated failures in concurrent requests.
    const patches = [
      [
        'var scheduleUpdate = (hostRef, isInitialLoad) => {',
        `var failHydrateUpdate = (hostRef, error) => {
          const elm = hostRef.$hostElement$;
          consoleError(error, elm);
          hostRef.$onRenderResolve$?.();
          hostRef.$onRenderResolve$ = void 0;
          hostRef.$onReadyResolve$?.(elm);
        };
        var scheduleUpdate = (hostRef, isInitialLoad) => {`,
      ],
      [
        'const dispatch = () => dispatchHooks(hostRef, isInitialLoad);',
        `const dispatch = async () => {
          try {
            await dispatchHooks(hostRef, isInitialLoad);
          } catch (error) {
            failHydrateUpdate(hostRef, error);
          }
        };`,
      ],
      [
        'Promise.all(childrenPromises).then(postUpdate).catch(postUpdate);',
        'Promise.all(childrenPromises).then(postUpdate).catch((error) => failHydrateUpdate(hostRef, error));',
      ],
      [
        'return instance[method](arg);',
        `const result = instance[method](arg);
        return isPromisey(result) ? Promise.resolve(result).catch((error) => consoleError(error, elm)) : result;`,
      ],
      [
        'try {\n          new Cstr(hostRef);\n        } catch (e) {\n          consoleError(e, elm);\n        }',
        'new Cstr(hostRef);',
      ],
    ];
    for (const [source, replacement] of patches) {
      if (code.split(source).length !== 2) {
        throw new Error(
          `Stencil changed the hydration error boundary near ${source.split('\n')[0]}`,
        );
      }
      code = code.replaceAll(source, () => replacement);
    }
    return { code, map: null };
  },
};
