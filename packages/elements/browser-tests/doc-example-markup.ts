// These are attributes of HTML elements, independent of the component API.
const globals = new Set(
  'accesskey autocapitalize autocorrect autofocus class contenteditable dir draggable enterkeyhint exportparts hidden id inert inputmode is itemid itemprop itemref itemscope itemtype lang nonce part popover role slot spellcheck style tabindex title translate virtualkeyboardpolicy writingsuggestions'.split(
    ' ',
  ),
);
// HTML's form attributes for autonomous custom elements with formAssociated.
const nativeFormAttributes = new Set(['form', 'disabled', 'readonly', 'name']);

interface ComponentContract {
  attributes: readonly string[];
  slots: readonly string[];
}

export function exampleContainer(root: ParentNode): 'div' | 'main' {
  // A native main gives a snippet the same sectioning context as the docs.
  return root.querySelector('main, [role="main"], ki-app-shell') ? 'div' : 'main';
}

/** Visit inert template contents as well as the surrounding HTML. */
export function* exampleElements(root: ParentNode): Generator<Element> {
  for (const element of root.querySelectorAll('*')) {
    yield element;
    if (element.localName === 'template')
      yield* exampleElements((element as HTMLTemplateElement).content);
  }
}

export function contractIssues(
  elements: Iterable<Element>,
  contracts: ReadonlyMap<string, ComponentContract>,
  isFormAssociated?: (tag: string) => boolean,
): string[] {
  return Array.from(elements).flatMap((node) => {
    const tag = node.localName;
    const issues: string[] = [];
    if (tag.startsWith('ki-')) {
      const component = contracts.get(tag);
      if (!component) issues.push(`Unknown component <${tag}>`);
      else {
        for (const { name: attr } of Array.from(node.attributes)) {
          if (
            !globals.has(attr) &&
            !/^(aria|data)-/u.test(attr) &&
            !(attr.startsWith('on') && attr in node) &&
            !component.attributes.includes(attr) &&
            !(nativeFormAttributes.has(attr) && isFormAssociated?.(tag))
          ) {
            issues.push(`<${tag}> has undeclared attribute "${attr}"`);
          }
        }
      }
    }
    const parent = node.parentElement?.localName;
    const slot = node.getAttribute('slot');
    if (slot !== null && parent?.startsWith('ki-')) {
      if (!contracts.get(parent)?.slots.includes(slot)) {
        issues.push(`<${tag}> uses undeclared slot "${slot}" on <${parent}>`);
      }
    }
    return issues;
  });
}
