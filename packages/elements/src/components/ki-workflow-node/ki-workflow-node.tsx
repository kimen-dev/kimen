import '../../../icons/check-circle-2.js';
import '../../../icons/square-dashed.js';
import { Component, h, Prop } from '@stencil/core';

import { type KiWorkflowNodeStatus, workflowStatus } from './workflow-node-status';

/**
 * A step card showing its type, title, status and connection ports.
 *
 * @whenToUse Declare a step directly inside ki-workflow. Set step-id and heading.
 * @whenNotToUse Use ki-step for a linear process or ki-card for general content.
 * @slot - Plain text heading when the heading prop is absent.
 * @part card - The step surface.
 * @part input-port - The incoming port.
 * @part output-port - The outgoing port.
 * @part type - The step type.
 * @part heading - The step title.
 * @part status - The step status.
 */
@Component({ tag: 'ki-workflow-node', styleUrl: 'ki-workflow-node.css', shadow: true })
export class KiWorkflowNode {
  /**
   * Stable ID within the owning workflow. Connect edges to this ID.
   * @catalogRequired Supply a stable graph key.
   */
  @Prop({ reflect: true }) stepId = '';

  /** A short step category, such as Trigger or Agent. */
  @Prop({ reflect: true }) type = '';

  /**
   * Step title. HTML authors can alternatively supply plain text in the default slot.
   * @catalogRequired Supply visible step text.
   */
  @Prop({ reflect: true }) heading = '';

  /** Live execution status. */
  @Prop({ reflect: true }) status?: KiWorkflowNodeStatus;

  /** Custom status text, optionally including timing or other detail. */
  @Prop({ reflect: true }) statusText?: string;

  /** Registered Kimen icon name for the step type. */
  @Prop({ reflect: true }) iconName = 'square-dashed';

  /** Horizontal position in canvas coordinates. */
  @Prop({ reflect: true }) x?: number;

  /** Vertical position in canvas coordinates. */
  @Prop({ reflect: true }) y?: number;

  /** Marks this step as selected. */
  @Prop({ reflect: true }) selected = false;

  /** Default text for status done. */
  @Prop() doneLabel = 'Done';

  /** Default text for status running. */
  @Prop() runningLabel = 'Running';

  /** Default text for status waiting. */
  @Prop() waitingLabel = 'Waiting';

  /** Default text for status failed. */
  @Prop() failedLabel = 'Failed';

  render() {
    const status = workflowStatus(this.status, this.statusText, {
      done: this.doneLabel,
      running: this.runningLabel,
      waiting: this.waitingLabel,
      failed: this.failedLabel,
    });
    return (
      <div part="card">
        {this.selected && <span class="selection-marker" aria-hidden="true" />}
        <span part="input-port" aria-hidden="true" />
        <span part="output-port" aria-hidden="true" />
        <div class="type-row">
          <span class="icon" aria-hidden="true">
            <ki-icon name={this.iconName} />
          </span>
          <bdi part="type">{this.type}</bdi>
        </div>
        <bdi part="heading">{this.heading || <slot />}</bdi>
        {status && (
          <span part="status" data-status={this.status}>
            {this.status === 'done' && <ki-icon aria-hidden="true" name="check-circle-2" />}
            {this.status === 'running' && (
              <ki-spinner aria-hidden="true" size="sm" label={status} />
            )}
            <bdi>{status}</bdi>
          </span>
        )}
      </div>
    );
  }
}
