import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import dotenv from 'dotenv';
import type { IncomingMessage, ServerResponse } from 'node:http';

function localApiDevPlugin(): Plugin {
  return {
    name: 'local-api-dev-middleware',
    configureServer(server) {
      dotenv.config();

      server.middlewares.use(
        '/api/submit-feedback',
        async (req: IncomingMessage, res: ServerResponse) => {
          try {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            const rawBody = Buffer.concat(chunks).toString('utf8');
            let parsedBody: unknown = undefined;
            if (rawBody) {
              try {
                parsedBody = JSON.parse(rawBody);
              } catch {
                parsedBody = rawBody;
              }
            }

            const mod = await server.ssrLoadModule('/api/submit-feedback.ts');
            const handler = mod.default;

            const vercelReq = Object.assign(req, {
              body: parsedBody,
              query: {},
              cookies: {},
            });

            const vercelRes = Object.assign(res, {
              status(code: number) {
                res.statusCode = code;
                return vercelRes;
              },
              json(payload: unknown) {
                if (!res.headersSent) {
                  res.setHeader('Content-Type', 'application/json; charset=utf-8');
                }
                res.end(JSON.stringify(payload));
                return vercelRes;
              },
              send(payload: unknown) {
                res.end(
                  typeof payload === 'string' ? payload : JSON.stringify(payload),
                );
                return vercelRes;
              },
            });

            await handler(vercelReq, vercelRes);
          } catch (err) {
            console.error('[vite-dev-api] Handler error:', err);
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
            }
            res.end(
              JSON.stringify({
                success: false,
                error: 'Local API handler error.',
              }),
            );
          }
        },
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiDevPlugin()],
});
