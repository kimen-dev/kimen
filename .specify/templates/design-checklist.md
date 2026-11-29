# Design checklist

Before a component, or a visual change to one, is ready for review:

- [ ] Each part names its source component, and the spec says "Derived from" for every visual decision.
- [ ] Heights and corners come from the control scale; containers from 8 to 18px; round only where section 2 allows.
- [ ] On the page: the card surface, a hairline, no shadow. Floating: one elevation token.
- [ ] Colours by role; tones only for state; controls of the same level share one colour.
- [ ] Hover, pressed, focus-visible and disabled, plus selected or on; transitions behind the reduced-motion gate.
- [ ] No native part left unstyled.
- [ ] Every value is a token alias; Material 3 is unchanged.
- [ ] Contrast: text 4.5:1, boundaries and marks 3:1, in light, dark and more contrast.
- [ ] onmars visual tests in light and dark, and a gallery that shows the real states.
