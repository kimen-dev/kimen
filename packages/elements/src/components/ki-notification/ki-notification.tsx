import { Component, Prop } from '@stencil/core';

/**
 * An authored notification displayed by a notification center.
 *
 * @whenToUse Declare notification rows in HTML or a guarded spec.
 * @whenNotToUse Standalone status messages or temporary feedback.
 * @slot - Plain text supporting content.
 */
@Component({ tag: 'ki-notification', styleUrl: 'ki-notification.css', shadow: true })
export class KiNotification {
  /**
   * Stable identifier reported when this notification is activated.
   * @catalogRequired
   */
  @Prop({ reflect: true }) value = '';

  /**
   * Notification title.
   * @catalogRequired
   */
  @Prop({ reflect: true }) heading = '';

  /** Optional time label, such as Yesterday. */
  @Prop({ reflect: true }) time = '';

  /** Optional heading for the group containing this item. */
  @Prop({ reflect: true }) group = '';

  /** Whether the notification has been read. */
  @Prop({ reflect: true }) read = false;

  /** Whether this notification appears under Mentions. */
  @Prop({ reflect: true }) mention = false;

  /** Actor initials for a notification about a person. */
  @Prop({ reflect: true }) actor = '';

  /** Decorative icon name for a system notification. */
  @Prop({ reflect: true }) iconName = '';

  /** Optional visible action label. The action reports the value open. */
  @Prop({ reflect: true }) actionLabel = '';

  render(): null {
    return null;
  }
}
