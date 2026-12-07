---
'@kimen/elements': major
'@kimen/tokens': major
'@kimen/react-native': minor
'@kimen/animation': patch
---

# Component design fidelity and native parity

## Major

- Onmars reading text now uses weight 500 and more panels share the Card surface. Code keeps its regular weight. Themes can keep using the published component tokens to override individual surfaces and controls.
- Onmars ranked bars and funnels use `--ki-chart-1` when `highlight` is unset. Material 3 ranked bars keep `--ki-chart-neutral` on web and native. When a highlight is set, the other marks use `--ki-chart-neutral`. The neutral defaults are grey, including combined donut categories and neutral sparklines.
- FileUpload labels are transparent by default and file rows use the base surface. Set `--ki-file-upload-row-bg` to colour both, or leave it unset to use each part’s own default. Forms expose native `input` and `change` events on the host. A change fires once per committed edit, and setting a value from the application stays silent. The `custom-error` attribute can supply the visible validation message.
- Scatter plots only read a size channel when it names a quantitative field. Existing plots with missing or incompatible size channels keep their default mark size. Omit a CallStack scene's `returnsLabel` to keep the default “Returns” heading, or set it to localize the heading.

## Minor

- Stock corners and typed text can follow the control’s context. Explicit `--ki-button-toggle-radius`, `--ki-chip-radius` and `--ki-input-sm-font-size` overrides still reach those parts. Their web defaults can be unset while each control supplies its own fallback.
- Checked menu and combobox rows have selected-state paint. A Combobox theme can continue to set the existing active option colours.
- Attach in PromptInput uses Button quaternary state tokens and retains its transparent border in Material 3. Onmars Pagination uses transparent arrows in the numbered layout and secondary arrows in the compact layout. Menu shortcut hints use 12 px caption text and CommandPalette provides keycaps.
- Native pickers report edited values through their input and change callbacks when the corresponding web control reports them. Native charts share the revised palette and respect the configured tick font weight. Native Calendar dates keep at least a 44 dp target in a narrow month grid. Native controls and cards pick up the revised shared tokens without requiring new theme imports.
- The core and per-tag token sheets carry the aliases needed for the controls they paint. Import the same sheets when a component borrows a token from another component family.
