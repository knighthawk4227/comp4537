import { Router } from 'express';
import { pool } from '../db';
import { requireAdmin, requireAuth } from '../auth';

export const meRouter = Router();

meRouter.get('/api/v1/me/usage', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS "totalRequests",
            COUNT(*) FILTER (WHERE endpoint = '/api/v1/ai/parse-rule')::int AS "aiRequests"
     FROM api_usage WHERE user_id = $1`,
    [req.user!.id],
  );
  res.json(rows[0]);
});

meRouter.get('/api/v1/admin/users', requireAuth, requireAdmin, async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.role, u.created_at AS "createdAt", COUNT(a.id)::int AS "totalRequests"
     FROM users u LEFT JOIN api_usage a ON a.user_id = u.id
     GROUP BY u.id ORDER BY u.id`,
  );
  res.json(rows);
});
