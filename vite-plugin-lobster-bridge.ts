import type { Plugin } from 'vite';
import { execFile, type ChildProcess } from 'child_process';
import type { IncomingMessage, ServerResponse } from 'http';

interface CurrentRun { proc: ChildProcess }
let currentRun: CurrentRun | null = null;

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (d: Buffer) => (body += d.toString()));
    req.on('end', () => resolve(body));
  });
}

function jsonRes(res: ServerResponse, status: number, data: unknown) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

export function lobsterBridgePlugin(): Plugin {
  return {
    name: 'lobster-bridge',
    // Return a post-hook so it runs after built-in Vite middleware but we
    // intercept before the 404 handler. For API routes Vite never touches them.
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];

        if (req.method === 'POST' && url === '/api/run') {
          console.log('🦞 [bridge] /api/run received');
          let params: { yaml?: string; workflowName?: string; agentId?: string };
          try {
            params = JSON.parse(await readBody(req));
          } catch {
            return jsonRes(res, 400, { error: 'Invalid JSON body' });
          }

          const { yaml, workflowName, agentId } = params;
          if (!yaml) return jsonRes(res, 400, { error: 'yaml required' });

          const name = workflowName || 'workflow';
          const agent = agentId || 'main';
          const message = `Please run this lobster workflow. Save it to /tmp/lobsterclaw-${name}.yaml and execute it:\n\n\`\`\`yaml\n${yaml}\n\`\`\`\n\nRun: lobster run --file /tmp/lobsterclaw-${name}.yaml`;
          console.log(`🦞 [bridge] agent=${agent}  workflow=${name}`);

          try {
            const proc = execFile(
              'openclaw',
              ['agent', '--agent', agent, '--message', message, '--json'],
              { maxBuffer: 10 * 1024 * 1024 },
              (err, stdout) => {
                currentRun = null;
                console.log('🦞 [bridge] agent done, err=', err?.message ?? null);
                if ((err as (NodeJS.ErrnoException & { killed?: boolean }) | null)?.killed) {
                  return jsonRes(res, 200, { stopped: true });
                }
                if (err) return jsonRes(res, 200, { error: err.message });
                try {
                  const parsed = JSON.parse(stdout) as { result?: { payloads?: { text?: string }[] } };
                  return jsonRes(res, 200, { output: parsed?.result?.payloads?.[0]?.text ?? stdout });
                } catch {
                  return jsonRes(res, 200, { output: stdout });
                }
              },
            );
            currentRun = { proc };
          } catch (e) {
            return jsonRes(res, 500, { error: `Failed to start openclaw: ${String(e)}` });
          }
          return; // response sent in execFile callback
        }

        if (req.method === 'POST' && url === '/api/stop') {
          console.log('🦞 [bridge] /api/stop received');
          let params: { agentIds?: string[] } = {};
          try { params = JSON.parse(await readBody(req)); } catch {}

          if (currentRun) {
            try { currentRun.proc.kill('SIGTERM'); } catch {}
            currentRun = null;
          }

          for (const id of (params.agentIds ?? [])) {
            console.log(`🦞 [bridge] /stop → agent=${id}`);
            execFile('openclaw', ['agent', '--agent', id, '--message', '/stop'], () => {});
          }

          return jsonRes(res, 200, { stopped: true });
        }

        next();
      });
    },
  };
}
