import {
  defineContainer as defineStencilContainer,
  type StencilVueComponent,
} from '@stencil/vue-output-target/runtime';
import type { RenderFunction, SetupContext } from 'vue';

export type { StencilVueComponent };

/** Re-emit dialog lifecycle events only from the wrapped element. */
export function defineContainer<Props>(
  tag: string,
  defineCustomElement: () => void,
  props: string[],
  events: string[],
): StencilVueComponent<Props> {
  const component = defineStencilContainer<Props>(tag, defineCustomElement, props, events);
  const options = component as typeof component & {
    setup: (props: Readonly<Props>, context: SetupContext) => RenderFunction;
  };
  const setup = options.setup;
  options.setup = (props, context) =>
    setup(props, {
      ...context,
      emit(name: string, event: unknown) {
        if (!(event instanceof Event)) return;
        const host = event.currentTarget;
        if (host && event.target === host) context.emit(name, event);
      },
    });
  return component;
}
