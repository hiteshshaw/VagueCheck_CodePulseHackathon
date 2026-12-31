import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function localAnalyzeApiPlugin(): Plugin {
  let serverEnv: Record<string, string | undefined> = {};

  return {
    name: 'vaguecheck-local-analyze-api',
    apply: 'serve',
    configResolved(config) {
      serverEnv = loadEnv(config.mode, config.envDir || config.root, '');
    },
    configureServer(server) {
      server.middlewares.use('/api/analyze', async (rawReq, res, next) => {
        const req = rawReq as unknown as {
          url?: string;
          method?: string;
          headers?: Record<string, string | string[] | undefined>;
          on: (event: string, listener: (arg?: Uint8Array | string) => void) => void;
        };

        if (!req.url || (req.url !== '/' && !req.url.startsWith('/?'))) {
          next();
          return;
        }

        const chunks: Uint8Array[] = [];
        let totalBytes = 0;

        req.on('data', (chunk) => {
          if (!chunk) return;
          const bytes =
            typeof chunk === 'string'
              ? new TextEncoder().encode(chunk)
              : new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
          totalBytes += bytes.byteLength;
          chunks.push(bytes);
        });

        req.on('error', () => {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Unable to read request body.' }));
        });

        req.on('end', async () => {
          try {
            const combined = new Uint8Array(totalBytes);
            let offset = 0;
            for (const c of chunks) {
              combined.set(c, offset);
              offset += c.byteLength;
            }
            const rawBody = new TextDecoder('utf-8').decode(combined);

            const mod = (await server.ssrLoadModule('/api/analyze.ts')) as {
              handleAnalyzeRequest: (
                req: {
                  method?: string;
                  body?: string;
                  headers?: Record<string, string | string[] | undefined>;
                },
                res: {
                  status: (code: number) => { json: (payload: unknown) => void; end: (body?: string) => void };
                  setHeader: (name: string, value: string) => void;
                },
                options?: { env?: Record<string, string | undefined> }
              ) => Promise<void>;
            };

            const resAdapter = {
              setHeader(name: string, value: string) {
                res.setHeader(name, value);
              },
              status(code: number) {
                res.statusCode = code;
                return {
                  json(payload: unknown) {
                    if (!res.headersSent) {
                      res.setHeader('Content-Type', 'application/json; charset=utf-8');
                    }
                    res.end(JSON.stringify(payload));
                  },
                  end(body?: string) {
                    res.end(body ?? '');
                  },
                };
              },
            };

            await mod.handleAnalyzeRequest(
              {
                method: req.method,
                body: rawBody,
                headers: req.headers,
              },
              resAdapter,
              { env: serverEnv }
            );
          } catch {
            if (!res.headersSent) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.end(JSON.stringify({ error: 'Local API middleware failed.' }));
            }
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localAnalyzeApiPlugin()],
  server: {
    port: 5173,
  },
});
