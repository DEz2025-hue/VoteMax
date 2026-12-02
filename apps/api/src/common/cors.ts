/**
 * Browser origins allowed to call the API. `CORS_ORIGINS` is a comma-separated list (so the site can be
 * reached from its custom domain and its Vercel address at once); without it the single `WEB_ORIGIN` is used.
 */
export function parseAllowedOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const raw = env.CORS_ORIGINS ?? env.WEB_ORIGIN ?? 'http://localhost:3000';
  return raw.split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean);
}
