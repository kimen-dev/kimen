function sceneFacadeVariables(id) {
  if (id === 'call-stack') {
    return {
      definitionImport: "import { definition } from '../../scenes/call-stack.js';",
      playerData: 'Parameters<typeof definition.build>[1]',
      customProps: `

  /** Override the scene's return heading. Falls back to the authored label or "Returns". */
  @Prop() returnsLabel?: string;

  @Watch('returnsLabel')
  protected returnsLabelChanged(): void {
    this.player?.layoutChanged();
  }

  private resolveCallStack() {
    const build: typeof definition.build = (stage, data, timing) => {
      const label = this.returnsLabel;
      definition.build(
        stage,
        typeof label === 'string' ? { ...data, returnsLabel: label } : data,
        timing,
      );
    };
    return { ...definition, build };
  }`,
      stageName: 'stageLabel = definition.descriptor.name',
      playerDefinition: 'this.resolveCallStack()',
    };
  }
  if (id !== 'custom') {
    return {
      definitionImport: `import { definition } from '../../scenes/${id}.js';`,
      playerData: 'Parameters<typeof definition.build>[1]',
      customProps: '',
      stageName: 'stageLabel = definition.descriptor.name',
      playerDefinition: 'definition',
    };
  }
  return {
    definitionImport: "import { customScene } from '../../custom/registry.js';",
    playerData: 'unknown',
    customProps: `

  /** Namespaced ID registered with defineScene before mounting this element. */
  @Prop() type = '';
  /** Instruction displayed when the custom scene is unavailable. */
  @Prop() unknownSceneLabel = 'Register this scene before playing it.';

  @Watch('type')
  @Watch('unknownSceneLabel')
  protected sceneChanged(): void {
    this.player?.setDefinition(this.resolveScene());
  }

  private resolveScene() {
    return customScene(this.host.ownerDocument, this.type);
  }`,
    stageName: 'stageLabel?: string',
    playerDefinition: 'this.resolveScene()',
  };
}

module.exports = { sceneFacadeVariables };
