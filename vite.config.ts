import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  handleRankGet,
  handleRankPost,
  validateSubmission,
  type RankCategory,
} from './api/rank';

const VALID_CATEGORIES = new Set<RankCategory>([
  'overall',
  'reaction',
  'memory',
  'color',
  'sense',
  'stroop',
]);

function localRankApiPlugin(): Plugin {
  return {
    name: 'spec-lab-local-rank-api',
    configureServer(server) {
      server.middlewares.use('/api/rank', async (req, res, next) => {
        if (!req.url) return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');

        try {
          if (req.method === 'GET') {
            const url = new URL(req.url, 'http://localhost');
            const rawCat = (url.searchParams.get('category') || 'overall') as RankCategory;
            const category: RankCategory = VALID_CATEGORIES.has(rawCat) ? rawCat : 'overall';
            const playerId = url.searchParams.get('playerId') || undefined;
            const data = await handleRankGet(category, playerId);
            res.statusCode = 200;
            res.end(JSON.stringify(data));
            return;
          }

          if (req.method === 'POST') {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            const rawBody = Buffer.concat(chunks).toString('utf-8');
            const parsed = JSON.parse(rawBody || '{}');
            const validated = validateSubmission(parsed);
            if (!validated.ok) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: validated.error }));
              return;
            }
            const data = await handleRankPost(validated.data);
            res.statusCode = 200;
            res.end(JSON.stringify(data));
            return;
          }

          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method Not Allowed' }));
        } catch (err) {
          console.error('[local /api/rank]', err);
          res.statusCode = 500;
          res.end(JSON.stringify({ error: 'Internal Server Error' }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localRankApiPlugin()],
});
