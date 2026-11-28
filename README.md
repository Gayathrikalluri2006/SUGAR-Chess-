# SUGAR-Chess-

## Online duels

Online rooms use Upstash Redis for shared, persistent game state.

Configure either Vercel KV or Upstash variables:

- `KV_REST_API_URL` and `KV_REST_API_TOKEN`
- or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`

If Redis is not configured, the app runs with a temporary in-memory room store. This is suitable for local development only; deploy with Redis for rooms that must remain available across server instances and restarts.
