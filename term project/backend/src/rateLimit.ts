import { NextFunction, Request, Response } from 'express';

export function rateLimit(max: number, windowMs: number, keyFn: (req: Request) => string = (req) => req.ip ?? 'unknown') {
  const hits = new Map<string, { count: number; reset: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = keyFn(req);
    const entry = hits.get(key);
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs });
      return next();
    }
    entry.count++;
    if (entry.count > max) return res.status(429).json({ error: 'Too many requests, try again later' });
    next();
  };
}
