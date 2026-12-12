# ki-option-group

> A named group of options in a `ki-select`, shown under a heading. Like `ki-option`, it is declarative data: the owning `ki-select` paints the heading and the options, announces them as a group named by the label, and skips the heading in keyboard navigation and typeahead. Grouping changes neither the order, the values nor the submitted value.

## When to use

split a long `ki-select` list into named sections, such as the
parts of a document or the families of a model list.

## When not to use

`ki-option-group` outside a `ki-select`, nesting it inside
another group, using it in `ki-combobox` (which keeps a flat list), or for a
heading that should be selectable (declare an option instead).

## Examples

A group names a section of a `ki-select` list. Its `label` is the visible heading and the accessible name of the group; the options keep their own values:

```html
<ki-select label="Chapter" name="chapter" placeholder="Choose a chapter">
  <ki-option-group label="Part one">
    <ki-option value="intro">Introduction</ki-option>
    <ki-option value="scope">Scope</ki-option>
  </ki-option-group>
  <ki-option-group label="Part two">
    <ki-option value="method">Method</ki-option>
  </ki-option-group>
</ki-select>
```

An option takes an `end` slot for a status word or badge, a `ki-divider` between options draws a rule, and a `footer` slot on the select adds a note below the list. The end content is read as the option's description, never as part of its name:

```html
<ki-select label="Model" name="model" placeholder="Choose a model">
  <ki-option value="a">Model A<span slot="end">connected</span></ki-option>
  <ki-option value="b">Model B<span slot="end">draft</span></ki-option>
  <ki-divider></ki-divider>
  <ki-option value="c">Model C</ki-option>
  <span slot="footer">Draft models are not billed.</span>
</ki-select>
```

Do not use a group in `ki-combobox`, which keeps a flat list, and do not nest groups.

## Token stylesheets

- `@kimen/tokens/css/core` once per page and `@kimen/tokens/css/ki-option-group`: the default, only the tokens ki-option-group needs, including those of the components it renders. Load the sheet of every ki-* tag the page uses.
- `@kimen/tokens/css`: every token, once per page, instead of the core and the tag sheets. The simple alternative.

[Boolean attributes](boolean-attributes.md).

## Attributes

- `label` (string, required): Heading shown above the group's options and the accessible name of the group in the list. When NOT to use: do not leave it empty; an unnamed group is announced without a name.

## JavaScript properties

None.

## Slots

- (default): `ki-option` children of the group, and `ki-divider` children that separate them. They do not paint here; the select mirrors them.

## Parts

None.

## Events

None.

## Methods

None.

## CSS custom properties

None.
