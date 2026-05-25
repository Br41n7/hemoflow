/**
 * Centralized error handling middleware.
 * Catches anything passed via next(err) and returns a uniform JSON response.
 */
function errorHandler(err, req, res, next) {
  const isDev = process.env.NODE_ENV !== 'production';

  // Log all errors server-side
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.path} — ${err.message}`);
  if (isDev) console.error(err.stack);

  // SQLite unique constraint violation
  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'A record with that value already exists.' });
  }

  // SQLite foreign key violation
  if (err.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') {
    return res.status(409).json({ error: 'Referenced record does not exist.' });
  }

  // Generic SQLite error
  if (err.code && err.code.startsWith('SQLITE_')) {
    return res.status(500).json({ error: 'Database error occurred.' });
  }

  const status = err.status || err.statusCode || 500;
  const message = status < 500 ? err.message : 'Internal server error';

  res.status(status).json({
    error: message,
    ...(isDev && status >= 500 ? { stack: err.stack } : {}),
  });
}

module.exports = errorHandler;
