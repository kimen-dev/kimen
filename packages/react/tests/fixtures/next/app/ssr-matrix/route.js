import { renderToString } from '@kimen/elements/hydrate';
import { observeSsrBatch } from '../../ssr-observed-render.mjs';

export async function POST(request) {
  const cases = await request.json();
  return Response.json(await observeSsrBatch(renderToString, cases));
}
