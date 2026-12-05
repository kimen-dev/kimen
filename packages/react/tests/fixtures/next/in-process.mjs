import { createServer, request } from 'node:http';
import { duplexPair } from 'node:stream';
import next from 'next';

export async function inProcessNext(fixture) {
  const app = next({ customServer: false, dev: false, dir: fixture });
  await app.prepare();
  const server = createServer(app.getRequestHandler());

  return {
    request(path, { method = 'GET', body } = {}) {
      return new Promise((resolve, reject) => {
        const [client, peer] = duplexPair();
        server.emit('connection', peer);
        const req = request(
          {
            path,
            method,
            headers: {
              host: 'localhost',
              connection: 'close',
              ...(body && {
                'content-type': 'application/json',
                'content-length': Buffer.byteLength(body),
              }),
            },
            createConnection: () => client,
          },
          async (response) => {
            try {
              const chunks = [];
              for await (const chunk of response) chunks.push(chunk);
              resolve({
                status: response.statusCode,
                body: Buffer.concat(chunks).toString('utf8'),
              });
            } catch (error) {
              reject(error);
            }
          },
        );
        req.on('error', reject);
        req.end(body);
      });
    },
    close: () => app.close(),
  };
}
