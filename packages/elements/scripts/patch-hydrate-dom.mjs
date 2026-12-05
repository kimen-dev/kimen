// Only the built Node renderer receives these mock DOM additions. The
// compiled browser runtime still uses native APIs for every component.
export function patchHydrateDom(renderer) {
  const selectorMethods =
    /querySelector\(([\w$]+)\)\{return [\w$]+\(\1,this\)\}querySelectorAll\(([\w$]+)\)\{return ([\w$]+)\(\2,this\)\}/gu;
  const matchesMethod = /matches\(([\w$]+)\)\{return ([\w$]+)\(\1,this\)\}/gu;
  const matchers = [...renderer.matchAll(matchesMethod)];
  if (renderer.match(selectorMethods)?.length !== 1 || matchers.length !== 1) {
    throw new Error('Review Stencil mock DOM selector methods before publishing');
  }
  const match = matchers[0][2];
  return (
    `import { MutationObserver, HTMLDetailsElement, matchesServerDom, selectServerDom } from './dom.mjs';\n` +
    renderer
      .replaceAll(
        matchesMethod,
        `matches(selector){return matchesServerDom(selector,this,${match})}`,
      )
      .replaceAll(
        selectorMethods,
        (_methods, _one, _all, select) =>
          `querySelector(selector){return this.querySelectorAll(selector)[0]??null}
        querySelectorAll(selector){return selectServerDom(selector,this,${select},${match})}
        toggleAttribute(name,force=!this.hasAttribute(name)){
          const present=this.hasAttribute(name);
          if(force&&!present)this.setAttribute(name,"");
          else if(!force&&present)this.removeAttribute(name);
          return Boolean(force);
        }`,
      )
  );
}
