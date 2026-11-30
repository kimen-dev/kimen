import { Component, Host, Prop, h } from '@stencil/core';

/**
 * Declares one event in a ki-calendar.
 *
 * @whenToUse Supply calendar events in HTML or in a guarded UI spec.
 * @whenNotToUse Use a ki-calendar for the interactive schedule itself.
 */
@Component({ tag: 'ki-calendar-event', styleUrl: 'ki-calendar-event.css', shadow: true })
export class KiCalendarEvent {
  /** Stable application ID. In HTML, the host id also works. @catalogRequired */
  @Prop({ reflect: true }) eventId?: string;

  /** Event title. @catalogRequired */
  @Prop({ reflect: true }) heading = '';

  /** A Gregorian ISO date or timestamp. @catalogRequired */
  @Prop({ reflect: true }) start = '';

  /** Exclusive end date or timestamp. */
  @Prop({ reflect: true }) end?: string;

  /** Calendar name shared by events in the same category. */
  @Prop({ reflect: true }) calendar?: string;

  render() {
    return <Host hidden />;
  }
}
