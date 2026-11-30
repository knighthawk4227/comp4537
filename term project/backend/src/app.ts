import express, { NextFunction, Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { config } from './config';
import { USAGE_HEADERS, usageLogger } from './usage';
import { openApiSpec } from './openapi';
import { authRouter } from './routes/auth';
import { meRouter } from './routes/me';
import { aiRouter } from './routes/ai';
import { rulesRouter } from './routes/rules';
import { alertsRouter } from './routes/alerts';
import { productsRouter } from './routes/products';

export const app = express();

app.set('trust proxy', 1);

// API documentation (Swagger UI) at /doc/. Mounted before the global helmet so it can relax
// the CSP for Swagger UI's own bundled assets; not counted toward anyone's free calls.
app.get('/doc/openapi.json', (_req, res) => res.json(openApiSpec));
app.use(
  '/doc',
  helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }),
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, { customSiteTitle: 'Watch Alerts API v1' }),
);

app.use(helmet());
app.use(
  cors({
    origin: [config.clientOrigin, ...config.extensionOrigins],
    credentials: true,
    exposedHeaders: USAGE_HEADERS, // lets the browser client read the free-call indicator
  }),
);
app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());
app.use(usageLogger);

app.get('/api/v1/health', (_req, res) => {
  res.json({ ok: true });
});

app.use(authRouter);
app.use(meRouter);
app.use(aiRouter);
app.use(alertsRouter);
app.use(rulesRouter);
app.use(productsRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON' });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});
