/** Every setting comes from the environment. Nothing secret is in the code. See .env.example. */
const env = (k: string) => process.env[k]?.trim() || undefined

export const config = {
  production: env('NODE_ENV') === 'production' || !!env('VERCEL'),
  databaseUrl: env('DATABASE_URL'),
  /** Signs access tokens. If unset, a random secret is generated once and kept in the database. Set it in production. */
  authSecret: env('AUTH_SECRET'),
  /** Origins that may call the API from a browser or the Android app. The website itself is same-origin and needs no entry. */
  corsOrigins: (env('CORS_ORIGINS') ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  accessTokenMinutes: 15,
  refreshTokenDays: 30,
  port: Number(env('PORT') ?? 8787),
}

/** The Android WebView page origin (Capacitor uses https://localhost) is always allowed; local dev origins only outside production. */
export function originAllowed(origin: string): boolean {
  if (origin === 'https://localhost' || origin === 'capacitor://localhost') return true
  if (config.corsOrigins.includes(origin)) return true
  return !config.production && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
}
