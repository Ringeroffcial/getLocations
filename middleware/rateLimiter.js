// middleware/rateLimiter.js

const rateLimitWindowMs = 60 * 1000;
const maxRequestsPerWindow = 10;
const ipRequests = new Map();

function rateLimiter(req, res, next) {
  const ip = req.ip;
  const now = Date.now();

  if (!ipRequests.has(ip)) ipRequests.set(ip, []);
  const timestamps = ipRequests.get(ip);

  while (timestamps.length && timestamps[0] <= now - rateLimitWindowMs) {
    timestamps.shift();
  }

  if (timestamps.length >= maxRequestsPerWindow) {
    return res.status(429).json({ error: 'Too many requests, try again later.' });
  }

  timestamps.push(now);
  next();
}

export default rateLimiter;
