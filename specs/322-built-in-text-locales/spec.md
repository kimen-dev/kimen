# Built-in component text in other languages

Text the components write on their own (the skip link, close, copy and
collapse buttons, region names, validation messages) is English by default.
Its only translation path today is the `*-label` attribute on every instance.
Locale packs make that text follow the page language. A pack is plain data
keyed by component and property. English is the base and needs no import.

```js
import '@kimen/elements/locales/es'; // registers the Spanish pack
import { setLocale } from '@kimen/elements/locale';
setLocale('es'); // optional page default
```

## Resolution

For each built-in string of an instance, the first rule that applies wins:

1. **An explicit value.** A `*-label` attribute or property whose value is not
   the English default. The attribute stays the per-instance override and its
   name and default do not change. A value equal to the English default is the
   default: to keep English on a Spanish page, declare `lang="en"` on the
   element or an ancestor below `<html>`.
2. **The pack of the nearest `lang`.** With a page locale set, the walk stops
   below the `<html>` element, because `setLocale` is the page language and
   replaces `<html lang>`. The walk is the one that already
   drives number and date formatting (ancestors, slotted content and shadow
   hosts). A regional subtag falls back to its language (`es-ES`, `es-419` to
   `es`). `lang` selects English itself (`en`, `en-GB`) and any language that
   has a registered pack. A language without a pack is ignored: the page
   locale applies.
3. **The page locale** set with `setLocale(tag)`.
4. **English.**

A `lang` on an element inside the page therefore wins over `setLocale`, so a Spanish page can quote
an English block. `setLocale` is the default for content that declares no
language the library can serve. `setLocale(undefined)` clears it.

On the server, `setLocale` is process-wide state: server renderers that serve
several languages declare `lang` per request instead.

## Reactivity

Packs and `setLocale` share one store on `globalThis`, so every Stencil build
(lazy, custom elements, hydrate) and every pack module sees the same state.
Components that use locale text subscribe while connected, and re-render when
a pack registers or `setLocale` changes. A later change of a `lang` attribute
is not observed: it applies at the component's next render. This is a phase 1
choice.

## The English base

The base is `packages/elements/generated/locale-base.json`, generated from the
documented defaults of the component contract (`generated/docs.json`): every
string property with a non-empty literal default whose name ends in `Label`,
`Text`, `Message`, `Title` or `Error`, or is `label`, `heading`, `placeholder`
or another name the generator lists. The component keeps the English literal
as its default, so attributes, defaults, the public API and the native contract
do not change. Packs live in `packages/elements/src/locales/<tag>.json`. The
build writes the consumable modules (`locales/<tag>.js`, `locales/index.js`).

## Native

`@kimen/react-native` imports the same registry in place (a shared module).
Native has no `lang` walk: `setLocale` and the registered packs decide, and
an explicit prop wins as on the web. Components re-render through
`useSyncExternalStore`.

## Phase 1 scope

The registry, the English base, the complete Spanish pack and the migration of
the components of one console screen: `ki-app-shell`, `ki-sidebar`,
`ki-table`, `ki-data-table`, `ki-menu`, `ki-dialog`, `ki-code-block`,
`ki-toaster`, `ki-toast` and `ki-alert` (native: those with a native
counterpart). The Spanish pack already holds the string of every component, so
the later migration only wires components.

## Scenario family coverage

| Family | Coverage | Justification |
| --- | --- | --- |
| Core behavior | S1-S10, S12 |
| Keyboard path | | N/A: the feature adds no input interaction. |
| Assistive-tech outcome | S1, S2, S3, S4, S9, S10, S11 name the controls in the accessibility tree. |
| Form participation | | N/A: the feature adds no form behavior. |
| Theming | | N/A: the feature changes no visual value. |

## Native applicability

| Scenario | Native |
| --- | --- |
| S1, S2 | applies: ki-dialog, ki-alert and ki-toast take their default text from the same registry. |
| S3, S5, S8 | not applicable: native has no `lang` ancestry; the page locale decides. |
| S4 | applies: an explicit label prop wins. |
| S6, S7 | applies: components re-render on `setLocale` or a late pack. |
| S9 | applies: `ki-table` row selection text keeps its placeholder. |
| S10 | not applicable: `ki-app-shell` and `ki-sidebar` have no native counterpart. |
| S11 | covers native directly. |
| S12 | applies: one pack serves both. |

## Gherkin

```gherkin
Feature: Built-in component text follows the page language
  Text the components write on their own (skip link, close, copy and collapse
  buttons, region names) comes from a locale pack. English needs no import.

  # S1
  Scenario: Built-in text is English by default
    Given a page without a language declaration or a locale pack
    When a full-screen ki-dialog opens
    Then its close button is named "Close"

  # S2
  Scenario: The page locale translates the built-in text
    Given the Spanish pack is loaded and the page locale is "es"
    When a full-screen ki-dialog opens
    Then its close button is named "Cerrar"

  # S3
  Scenario: The nearest language declaration picks the pack
    Given the Spanish pack is loaded and a ki-code-block sits inside an element with lang "es"
    When the code block renders
    Then its copy button is named "Copiar código"

  # S4
  Scenario: An explicit label overrides the locale
    Given the Spanish pack is loaded and a ki-toast has dismiss-label "Quitar" inside lang "es"
    When the toast renders
    Then its dismiss button is named "Quitar"

  # S5
  Scenario Outline: Regional subtags use the language pack and unknown languages use English
    Given the Spanish pack is loaded and a full-screen ki-dialog sits inside an element with lang "<lang>"
    When the dialog opens
    Then its close button is named "<name>"

    Examples:
      | lang   | name   |
      | es-ES  | Cerrar |
      | es-419 | Cerrar |
      | fr     | Close  |

  # S6
  Scenario: Changing the page locale updates components already on the page
    Given a ki-code-block rendered in English and the Spanish pack loaded
    When the page locale changes to "es"
    Then the same code block names its copy button "Copiar código"

  # S7
  Scenario: A pack that loads after first render updates mounted components
    Given the page locale is "es" and a full-screen ki-dialog is open in English
    When the Spanish pack finishes loading
    Then the open dialog names its close button "Cerrar"

  # S8
  Scenario: A nearer language declaration wins over the page locale
    Given the page locale is "es" and a ki-code-block sits inside an element with lang "en"
    When the code block renders
    Then its copy button is named "Copy code"

  # S9
  Scenario: Text with a placeholder keeps its values
    Given the Spanish pack is loaded and a ki-table with selection has a row named "Ana"
    When the table renders in a region with lang "es"
    Then that row's checkbox is named "Seleccionar Ana"

  # S10
  Scenario: The application shell and sidebar speak Spanish
    Given the Spanish pack is loaded and a ki-app-shell with a ki-sidebar sits inside lang "es"
    When the shell renders
    Then the skip link reads "Saltar al contenido principal" and the sidebar toggle reads "Contraer la barra lateral"

  # S11
  Scenario: Native components follow the page locale
    Given the Spanish pack is loaded and the page locale is "es"
    When a dismissible native alert renders
    Then its dismiss button is named "Descartar"

  # S12
  Scenario: Every pack covers the English text exactly
    Given the English base and every shipped locale pack
    When a pack is compared with the base
    Then it holds every English key, adds none and keeps each placeholder
```
