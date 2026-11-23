import { NextFunction, Request, Response } from 'express';
import { pool } from './db';

export function usageLogger(req: Request, res: Response, next: NextFunction) {
  res.on('finish', () => {
    if (req.method === 'OPTIONS') return;
    const endpoint = req.route ? req.baseUrl + req.route.path : '(unmatched)';
    const userId = req.user?.id ?? res.locals.userId ?? null;
    pool
      .query('INSERT INTO api_usage (user_id, method, endpoint, status_code) VALUES ($1, $2, $3, $4)', [
        userId,
        req.method,
        endpoint,
        res.statusCode,
      ])
      .catch((err) => console.error('usage log failed:', err.message));
  });
  next();
}
