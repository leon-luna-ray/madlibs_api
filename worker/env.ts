export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  RATE_LIMITER: RateLimit;
  AI: Ai;
  PHOTOS: R2Bucket;
}
