import { KiForm as ClientForm } from '../../dist/index.js';
import { KiForm as ServerForm } from '../../dist/next.js';

const schema = { type: 'object', properties: { note: { type: 'string' } } } as const;

export const clientSchema = <ClientForm schema={schema} />;
export const serverFields = (
  <ServerForm heading="Edit">
    <input name="note" />
  </ServerForm>
);

// @ts-expect-error Schema is a client property without a server attribute.
export const serverSchema = <ServerForm schema={schema} />;
