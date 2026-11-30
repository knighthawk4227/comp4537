import { Router } from 'express';
import { pool } from '../db';
import { requireAdmin, requireAuth } from '../auth';
import { getUsage } from '../usage';
import { config } from '../config';

export const meRouter = Router();

// The signed-in user's consumption, computed from the server-side api_usage log.
meRouter.get('/api/v1/me/usage', requireAuth, async (req, res) => {
  res.json(await getUsage(req.user!.id));
});

// Admin Table B: consumption per user (counted calls only; no tokens or password hashes).
meRouter.get('/api/v1/admin/users', requireAuth, requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.created_at AS "createdAt",
            COUNT(a.id) FILTER (WHERE a.counted)::int AS "totalRequests",
            COUNT(a.id) FILTER (WHERE a.counted) > $1 AS "exceeded"
     FROM users u LEFT JOIN api_usage a ON a.user_id = u.id
     GROUP BY u.id ORDER BY "totalRequests" DESC, u.id`,
    [config.freeApiCalls],
  );
  res.json(rows);
});

// Admin Table A: how many requests each endpoint has served (all requests, counted or not).
meRouter.get('/api/v1/admin/endpoints', requireAuth, requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT method, endpoint, COUNT(*)::int AS "totalRequests"
     FROM api_usage WHERE endpoint <> '(unmatched)'
     GROUP BY method, endpoint ORDER BY "totalRequests" DESC, endpoint, method`,
  );
  res.json(rows);
});
