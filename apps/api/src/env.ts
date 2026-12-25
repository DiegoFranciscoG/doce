export interface Env {
  DB: D1Database
  ASSETS?: Fetcher
  LIMITER?: RateLimit
  /** Branch where the daily job leaves the competitions and rulings. */
  DATA_URL: string
  /** Addresses of other copies of the web that may use this service, separated by spaces. */
  WEB_ORIGINS?: string
  /** Free key of the YouTube Data API. Without it the program links to YouTube's own search page. */
  YOUTUBE_KEY?: string
}
