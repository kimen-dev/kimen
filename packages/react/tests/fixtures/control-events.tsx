/* eslint-disable @nx/enforce-module-boundaries -- This fixture compiles the published paths a consumer imports. */
import { KiButton, type KiButtonEvents } from '@kimen/react/ki-button';
import { KiCheckbox, type KiCheckboxEvents } from '@kimen/react/ki-checkbox';
import { KiRating, type KiRatingEvents } from '@kimen/react/ki-rating';

declare const buttonChange: KiButtonEvents['onKiChange'];
declare const ratingChange: KiRatingEvents['onKiChange'];

export const oldButton: KiButtonEvents = { onKiChange: buttonChange };
export const oldCheckbox: KiCheckboxEvents = {};
export const oldRating: KiRatingEvents = { onKiChange: ratingChange };
export const oldName: string = oldButton.onKiChange;

declare const buttonActivate: NonNullable<KiButtonEvents['onKiActivate']>;
declare const checkboxActivate: NonNullable<KiCheckboxEvents['onKiActivate']>;
declare const ratingActivate: NonNullable<KiRatingEvents['onKiActivate']>;

export const newButton: KiButtonEvents = { ...oldButton, onKiActivate: buttonActivate };
export const newCheckbox: KiCheckboxEvents = { onKiActivate: checkboxActivate };
export const newRating: KiRatingEvents = { ...oldRating, onKiActivate: ratingActivate };

export const Controlled = () => (
  <>
    <KiButton
      controlled
      toggle
      onKiActivate={(event) => {
        event.detail.proposed satisfies boolean;
      }}
    >
      Bookmark
    </KiButton>
    <KiCheckbox
      controlled
      onKiActivate={(event) => {
        event.detail.current satisfies boolean;
      }}
    >
      Europe
    </KiCheckbox>
    <KiRating
      controlled
      label="Quality"
      onKiActivate={(event) => {
        event.detail.proposed satisfies number;
        // @ts-expect-error The proposal is numeric.
        event.detail.proposed satisfies boolean;
      }}
    />
  </>
);
