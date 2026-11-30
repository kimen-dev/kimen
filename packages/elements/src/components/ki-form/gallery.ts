import type { VisualGallery } from '../../../browser-tests/visual/galleries';

export default {
  html: `<ki-form heading="Contact details" message="Tell us where to send the receipt." field-grid>
  <ki-input label="Name" name="name" value="Alex" required></ki-input>
  <ki-input label="Email" name="email" type="email" required></ki-input>
</ki-form>
<ki-form heading="Shipping address" submit-label="Send" data-invalid-example>
  <ki-input label="City" name="city" required></ki-input>
</ki-form>`,
  prepare: async (wrapper) => {
    await wrapper.querySelector<HTMLKiFormElement>('[data-invalid-example]')?.validate(false);
  },
} satisfies VisualGallery;
