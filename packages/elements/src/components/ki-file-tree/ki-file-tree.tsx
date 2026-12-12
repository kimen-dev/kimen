import '../../../icons/code.js';
import '../../../icons/file-text.js';
import '../../../icons/file.js';
import '../../../icons/folder-open.js';
import '../../../icons/folder.js';
import { Component, Element, Event, type EventEmitter, h, Prop, State, Watch } from '@stencil/core';
import { localizer, watchLocale } from '../../utils/locale';
import { type FileNode, type KiFileTreeFile, fileHierarchy, readFiles } from './file-hierarchy';

const fileIcon = (name: string): string => {
  if (/\.(?:[cm]?[jt]sx?|css|html|py|rs|go|sh|vue|astro)$/iu.test(name)) return 'code';
  if (/\.(?:mdx?|txt|rst|log)$/iu.test(name)) return 'file-text';
  return 'file';
};

/**
 * Browse project paths with change badges and an optional source preview.
 *
 * @whenToUse inspect a set of files produced or changed by an agent.
 * @whenNotToUse browse a general hierarchy or compare two revisions of one file.
 * @slot preview - An optional application-provided preview of the selected file.
 * @part frame - The outer surface.
 * @part files - The file list and its header.
 * @part preview - The pane for selected file content.
 */
@Component({ tag: 'ki-file-tree', styleUrl: 'ki-file-tree.css', shadow: true })
export class KiFileTree {
  @Element() private readonly host!: HTMLElement;

  /** Project-relative paths and optional text previews, supplied through JavaScript. */
  @Prop({ attribute: null }) files?: readonly KiFileTreeFile[];

  /**
   * Serialized array of file records with path, status, size and optional content, language or highlight.
   * @catalogRequired
   */
  @Prop() filesJson = '[]';

  /** Selected relative path. */
  @Prop({ mutable: true }) selected = '';

  /** Displays the selected source or the named preview slot. */
  @Prop() preview = false;

  /** Header and accessible tree name. */
  @Prop() label = 'Project files';

  /** Accessible name of the preview pane. */
  @Prop() previewLabel = 'Preview';

  /** Message when there is no file to show. */
  @Prop() emptyLabel = 'No files';

  /** Message when the selected file has no supplied content. */
  @Prop() emptyPreviewLabel = 'No preview available';

  /** Accessible status for added files. */
  @Prop() addedLabel = 'Added';

  /** Accessible status for modified files. */
  @Prop() modifiedLabel = 'Modified';

  /** Accessible status for deleted files. */
  @Prop() deletedLabel = 'Deleted';

  /** Visible glyph for added files. */
  @Prop() addedMarkerLabel = 'A';

  /** Visible glyph for modified files. */
  @Prop() modifiedMarkerLabel = 'M';

  /** Visible glyph for deleted files. */
  @Prop() deletedMarkerLabel = 'D';

  /** Emitted when the reader selects a file. */
  @Event({ eventName: 'ki-select', bubbles: true, composed: true, cancelable: false })
  kiSelect!: EventEmitter<{ path: string }>;

  @State() private nodes: FileNode[] = [];
  @State() private expanded = new Map<string, boolean>();
  private filesByPath = new Map<string, KiFileTreeFile>();
  private tree: HTMLKiTreeElement | undefined;

  componentWillLoad(): void {
    this.readFiles();
  }

  @Watch('files')
  @Watch('filesJson')
  protected readFiles(): void {
    this.nodes = fileHierarchy(this.files ?? readFiles(this.filesJson));
    const pending = [...this.nodes];
    this.filesByPath = new Map();
    while (pending.length) {
      const node = pending.pop();
      if (node?.file) this.filesByPath.set(node.path, node.file);
      if (node?.children) pending.push(...node.children);
    }
  }

  @Watch('selected')
  protected revealSelected(): void {
    this.expanded = new Map(
      [...this.expanded].filter(([path]) => !this.selected.startsWith(`${path}/`)),
    );
  }

  private readonly select = (
    event: CustomEvent<{ selectedItems: HTMLKiTreeItemElement[] }>,
  ): void => {
    event.stopPropagation();
    const item = event.detail.selectedItems[0];
    const path = item?.getAttribute('data-file');
    if (path && this.filesByPath.has(path)) {
      this.selected = path;
      this.kiSelect.emit({ path });
      return;
    }
    if (item) item.selected = false;
    for (const element of this.tree?.querySelectorAll<HTMLKiTreeItemElement>(
      'ki-tree-item[data-file]',
    ) ?? []) {
      if (element.getAttribute('data-file') === this.selected) element.selected = true;
    }
    if (item) item.expanded = !item.expanded;
  };

  private readonly recordExpansion = (
    event: CustomEvent<{ item: HTMLKiTreeItemElement }>,
  ): void => {
    event.stopPropagation();
    const path = event.detail.item.getAttribute('data-folder');
    if (path !== null) {
      this.expanded = new Map(this.expanded).set(path, event.type === 'ki-expand');
    }
  };

  private renderNode(node: FileNode) {
    const { children, path, name, file } = node;
    const expanded =
      !!children && (this.expanded.get(path) ?? this.selected.startsWith(`${path}/`));
    const status = file?.status;
    const badge =
      status === 'added'
        ? ([
            this.text('addedLabel', this.addedLabel),
            this.text('addedMarkerLabel', this.addedMarkerLabel),
            'success',
          ] as const)
        : status === 'modified'
          ? ([
              this.text('modifiedLabel', this.modifiedLabel),
              this.text('modifiedMarkerLabel', this.modifiedMarkerLabel),
              'warning',
            ] as const)
          : status === 'deleted'
            ? ([
                this.text('deletedLabel', this.deletedLabel),
                this.text('deletedMarkerLabel', this.deletedMarkerLabel),
                'danger',
              ] as const)
            : undefined;
    return (
      <ki-tree-item
        key={`${children ? 'folder' : 'file'}:${path}`}
        expanded={expanded}
        iconName={children ? (expanded ? 'folder-open' : 'folder') : fileIcon(name)}
        data-file={file ? path : undefined}
        data-folder={children ? path : undefined}
        selected={!!file && this.selected === path}
      >
        <bdi>{name}</bdi>
        {badge && (
          <ki-badge size="sm" tone={badge[2]} title={badge[0]}>
            {` ${badge[1]}`}
            <span class="sr">, {badge[0]}</span>
          </ki-badge>
        )}
        {children?.map((child) => this.renderNode(child))}
      </ki-tree-item>
    );
  }

  private unwatchLocale: (() => void) | undefined;
  // Set at the start of each render, for the node helpers it calls.
  private text: ReturnType<typeof localizer> = (_key, value) => value;

  private connectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = watchLocale(this.host);
  }

  private disconnectedCallback(): void {
    this.unwatchLocale?.();
    this.unwatchLocale = undefined;
  }

  render() {
    this.text = localizer(this.host, 'ki-file-tree');
    const file = this.filesByPath.get(this.selected);
    return (
      <div part="frame">
        <section part="files" aria-label={this.text('label', this.label)}>
          <div class="tree-heading">{this.text('label', this.label)}</div>
          {this.nodes.length ? (
            <ki-tree
              label={this.text('label', this.label)}
              ref={(element) => {
                this.tree = element;
              }}
              onKi-selection-change={this.select}
              onKi-expand={this.recordExpansion}
              onKi-collapse={this.recordExpansion}
            >
              {this.nodes.map((node) => this.renderNode(node))}
            </ki-tree>
          ) : (
            <p>{this.text('emptyLabel', this.emptyLabel)}</p>
          )}
        </section>
        {this.preview && (
          <section part="preview" aria-label={this.text('previewLabel', this.previewLabel)}>
            <slot name="preview">
              {file?.content === undefined ? (
                <p>{this.text('emptyPreviewLabel', this.emptyPreviewLabel)}</p>
              ) : (
                <ki-code-block
                  filename={file.path}
                  language={
                    file.language ??
                    (file.path.includes('.') ? (file.path.split('.').at(-1) ?? '') : '')
                  }
                  highlight={file.highlight ?? ''}
                  lineNumbers
                >
                  {file.content}
                </ki-code-block>
              )}
            </slot>
          </section>
        )}
      </div>
    );
  }
}
