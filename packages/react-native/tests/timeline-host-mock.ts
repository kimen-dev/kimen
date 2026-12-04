import { createElement, useImperativeHandle, useRef } from 'react';
import type { ReactElement, Ref } from 'react';
import { StyleSheet } from 'react-native';
import type {
  MeasureLayoutOnSuccessCallback,
  StyleProp,
  TextProps,
  ViewProps,
  ViewStyle,
} from 'react-native';

interface RendererHost {
  readonly children: readonly (RendererHost | string)[];
  readonly type: string;
  readonly props: { readonly style?: StyleProp<ViewStyle> };
}

interface FabricNode {
  hasChildNodes(): boolean;
  readonly nodeType: number;
  readonly nodeName: string;
  readonly childNodes: readonly FabricNode[];
  readonly textContent: string;
  readonly offsetParent: object | null;
  getBoundingClientRect(): { height: number; width: number };
  measureLayout(parent: FabricNode, callback: MeasureLayoutOnSuccessCallback): void;
}

const publicHosts = new WeakMap<RendererHost, FabricNode>();
let childListReads = 0;

export function fabricChildListReads(): number {
  return childListReads;
}

// Fabric exposes the hidden host in childNodes and textContent but reports an empty rect.
function publicNode(
  node: RendererHost | string,
  inline = false,
  hiddenAncestor = false,
): FabricNode {
  const raw = typeof node === 'string';
  const text = !raw && node.type === 'Text';
  const custom = !raw && node.type === 'CustomTimelineHost';
  const virtual = text && inline;
  const cached = raw || virtual ? undefined : publicHosts.get(node);
  if (cached) return cached;
  const style = () => (raw ? undefined : StyleSheet.flatten(node.props.style));
  const hidden = () => hiddenAncestor || style()?.display === 'none';
  const layoutSize = () => {
    const { display, height, width } = style() ?? {};
    if (hidden() || display === 'contents' || virtual) return { height: 0, width: 0 };
    return {
      height: typeof height === 'number' ? height : 1,
      width: typeof width === 'number' ? width : 1,
    };
  };
  const host: FabricNode = {
    nodeType: raw ? 3 : 1,
    nodeName: virtual
      ? 'RN:Text'
      : text
        ? 'RN:Paragraph'
        : custom
          ? 'RN:CustomTimelineHost'
          : 'RN:View',
    get offsetParent() {
      return hidden() || custom ? null : {};
    },
    getBoundingClientRect() {
      const { height, width } = custom ? { height: 0, width: 0 } : layoutSize();
      const transform = style()?.transform;
      if (
        typeof transform !== 'string' &&
        transform?.some((part) => part && 'rotate' in part && part.rotate === '45deg')
      ) {
        const extent = (height + width) * Math.SQRT1_2;
        return { height: extent, width: extent };
      }
      return { height, width };
    },
    measureLayout(_parent, callback) {
      const { width, height } = layoutSize();
      callback(0, 0, width, height);
    },
    get childNodes() {
      childListReads += 1;
      return raw ? [] : node.children.map((child) => publicNode(child, text, hidden()));
    },
    hasChildNodes() {
      return this.childNodes.length > 0;
    },
    get textContent(): string {
      return raw ? node : this.childNodes.map((child) => child.textContent).join('');
    },
  };
  if (!raw && !virtual) publicHosts.set(node, host);
  return host;
}

type HostProps = ViewProps & Pick<TextProps, 'onPress'> & { ref?: Ref<FabricNode> };

export function mockFabricHost(type: 'Text' | 'View'): (props: HostProps) => ReactElement {
  return function MockHost({ ref, ...props }: HostProps) {
    const host = useRef<RendererHost>(null);
    // Text switches to a separate native host when it becomes pressable.
    const pressable = type === 'Text' && props.onPress != null;
    useImperativeHandle(ref, () => {
      const current = host.current;
      if (!current) throw new Error('Expected a committed Fabric host');
      return publicNode(current);
    }, [pressable]);
    return createElement(type, { ...props, key: pressable ? 1 : 0, ref: host });
  };
}
