import { createElement, useImperativeHandle, useRef } from 'react';
import type { ReactElement, Ref } from 'react';
import { StyleSheet } from 'react-native';
import type { StyleProp, ViewProps, ViewStyle } from 'react-native';

interface RendererHost {
  readonly children: readonly (RendererHost | string)[];
  readonly type: string;
  readonly props: { readonly style?: StyleProp<ViewStyle> };
}

interface FabricNode {
  readonly nodeType: number;
  readonly nodeName: string;
  readonly childNodes: readonly FabricNode[];
  readonly textContent: string;
  readonly offsetParent: object | null;
  getBoundingClientRect(): { height: number; width: number };
}

// Fabric exposes the hidden host in childNodes and textContent but reports an empty rect.
function publicNode(
  node: RendererHost | string,
  inline = false,
  hiddenAncestor = false,
): FabricNode {
  const raw = typeof node === 'string';
  const text = !raw && node.type === 'Text';
  const display = raw ? undefined : StyleSheet.flatten(node.props.style)?.display;
  const hidden = hiddenAncestor || display === 'none';
  const extent = hidden || display === 'contents' || (text && inline) ? 0 : 1;
  return {
    nodeType: raw ? 3 : 1,
    nodeName: text && inline ? 'RN:Text' : 'RN:View',
    offsetParent: hidden ? null : {},
    getBoundingClientRect: () => ({ height: extent, width: extent }),
    get childNodes() {
      return raw ? [] : node.children.map((child) => publicNode(child, text, hidden));
    },
    get textContent(): string {
      return raw ? node : this.childNodes.map((child) => child.textContent).join('');
    },
  };
}

type HostProps = ViewProps & { ref?: Ref<FabricNode> };

export function mockFabricHost(type: 'Text' | 'View'): (props: HostProps) => ReactElement {
  return function MockHost({ ref, ...props }: HostProps) {
    const host = useRef<RendererHost>(null);
    useImperativeHandle(ref, () => {
      const current = host.current;
      if (!current) throw new Error('Expected a committed Fabric host');
      return publicNode(current);
    });
    return createElement(type, { ...props, ref: host });
  };
}
