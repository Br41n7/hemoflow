/**
 * Simple in-memory rate limiter.
 * Limits each IP to `maxRequests` per `windowMs`.
 * Uses Map so it resets on server restart (acceptable for SQLite deployments).
 * For multi-instance deployments, swap out the store for Redis.
 */
function createRateLimiter({ windowMs = 60_000, maxRequests = 100, message = 'Too many requests, please slow down.' } = {}) {
  const store = new Map(); // ip -> { count, resetAt }

  return (req, res, next) => {
    const ip = req.ip || req.connection?.remoteAddress || 'unknown';
    const now = Date.now();
    const entry = store.get(ip);

    if (!entry || now > entry.resetAt) {
      store.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    entry.count++;
    if (entry.count > maxRequests) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.set('Retry-After', retryAfter);
      return res.status(429).json({ error: message, retryAfter });
    }

    next();
  };
}

// Strict limiter for write operations
const writeLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });

// General limiter for all routes
const generalLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 200 });

module.exports = { writeLimiter, generalLimiter };
