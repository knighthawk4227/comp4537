import { NextFunction, Request, Response } from 'express';
import { config } from './config';
import { pool } from './db';

// Endpoints that never use up the free allowance (spec: auth, docs, preflight are excluded).
const UNCOUNTED = new Set([
  'POST /api/v1/auth/register',
  'POST /api/v1/auth/login',
  'POST /api/v1/auth/token',
  'POST /api/v1/auth/logout',
  'GET /api/v1/health',
]);

/** Route template for the current request, e.g. "/api/v1/rules/:id"; "(unmatched)" for 404s, docs, etc. */
export function endpointOf(req: Request): string {
  return req.route ? req.baseUrl + req.route.path : '(unmatched)';
}

export function isCounted(method: string, endpoint: string): boolean {
  if (method === 'OPTIONS' || !endpoint.startsWith('/api/v1/')) return false;
  return !UNCOUNTED.has(`${method} ${endpoint}`);
}

export interface UsageSummary {
  totalRequests: number;
  aiRequests: number;
  freeLimit: number;
  remaining: number;
  exceeded: boolean;
}

export async function getUsage(userId: number): Promise<UsageSummary> {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS "totalRequests",
            COUNT(*) FILTER (WHERE endpoint = '/api/v1/ai/parse-rule')::int AS "aiRequests"
     FROM api_usage WHERE user_id = $1 AND counted`,
    [userId],
  );
  const { totalRequests, aiRequests } = rows[0];
  const freeLimit = config.freeApiCalls;
  return {
    totalRequests,
    aiRequests,
    freeLimit,
    remaining: Math.max(0, freeLimit - totalRequests),
    exceeded: totalRequests > freeLimit,
  };
}

/**
 * Called by requireAuth once the user is known. Tells the client, on every counted response,
 * how many calls this user has made (including this one) and whether the free 20 are used up.
 * The service itself is never blocked.
 */
export async function attachUsageHeaders(req: Request, res: Response, userId: number): Promise<void> {
  if (!isCounted(req.method, endpointOf(req))) return;
  const { rows } = await pool.query('SELECT COUNT(*)::int AS n FROM api_usage WHERE user_id = $1 AND counted', [userId]);
  const used = rows[0].n + 1; // this request is logged when the response finishes
  res.set('X-Api-Calls-Used', String(used));
  res.set('X-Api-Calls-Limit', String(config.freeApiCalls));
  res.set('X-Api-Calls-Exceeded', String(used > config.freeApiCalls));
}

/** Logs every finished request (for admin stats); marks which ones count toward the allowance. */
export function usageLogger(req: Request, res: Response, next: NextFunction) {
  res.on('finish', () => {
    if (req.method === 'OPTIONS') return;
    const endpoint = endpointOf(req);
    const userId = req.user?.id ?? res.locals.userId ?? null;
    pool
      .query('INSERT INTO api_usage (user_id, method, endpoint, status_code, counted) VALUES ($1, $2, $3, $4, $5)', [
        userId,
        req.method,
        endpoint,
        res.statusCode,
        isCounted(req.method, endpoint),
      ])
      .catch((err) => console.error('usage log failed:', err.message));
  });
  next();
}

export const USAGE_HEADERS = ['X-Api-Calls-Used', 'X-Api-Calls-Limit', 'X-Api-Calls-Exceeded'];
