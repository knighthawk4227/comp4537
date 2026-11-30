function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT ?? 3000),
  // Free API calls per user; past this the service continues but the client is warned
  freeApiCalls: Math.max(1, Number(process.env.FREE_API_CALLS ?? 20) || 20),
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  clientOrigin: required('CLIENT_ORIGIN'),
  // Optional comma-separated chrome-extension://<id> origins allowed by CORS
  extensionOrigins: (process.env.EXTENSION_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  // Public URL of our UCP agent profile (served by this API at /.well-known/ucp/agent-profile.json).
  // Empty = skip UCP and use the Ajax product API only.
  agentProfileUrl: process.env.AGENT_PROFILE_URL ?? '',
  checker: {
    enabled: process.env.CHECKER_ENABLED !== 'false',
    intervalMinutes: Math.max(1, Math.round(Number(process.env.CHECK_INTERVAL_MINUTES ?? 15)) || 15),
  },
  ai: {
    provider: process.env.AI_PROVIDER ?? 'gemini',
    model: required('AI_MODEL'),
    apiKey: required('AI_API_KEY'),
  },
};
