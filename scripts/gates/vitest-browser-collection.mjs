import { realpathSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { relative } from 'node:path';

// Vitest builds the suite in its real project and browser before this hook
// runs. Snapshot names now, before hooks, runtime skips, and results.
export default class BrowserCollectionReporter {
  constructor() {
    this.workspace = realpathSync(process.env.KIMEN_BROWSER_WORKSPACE);
    this.output = process.env.KIMEN_BROWSER_COLLECTION;
    this.engine = process.env.KIMEN_BROWSER_ENGINE;
  }

  identity(module) {
    return {
      path: relative(this.workspace, realpathSync(module.moduleId)),
      project: module.project.name,
    };
  }

  onTestRunStart(specifications) {
    this.planned = specifications.map((spec) => this.identity(spec));
    this.specs = [];
  }

  onTestModuleCollected(module) {
    this.specs.push({
      ...this.identity(module),
      cases: Array.from(module.children.allTests(), (test) => test.fullName),
    });
  }

  async onTestRunEnd(modules) {
    await writeFile(
      this.output,
      JSON.stringify({
        schemaVersion: 2,
        workspace: this.workspace,
        engine: this.engine,
        planned: this.planned,
        specs: this.specs,
        // Vitest's JSON reporter uses this same module order and omits project.
        reported: modules.map((module) => this.identity(module)),
      }),
    );
  }
}
