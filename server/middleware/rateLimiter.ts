import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const userRequestCounts = new Map<string, RateLimitRecord>();

// Clean up stale records periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of userRequestCounts.entries()) {
    if (now > record.resetTime) {
      userRequestCounts.delete(key);
    }
  }
}, 60000);

export function rateLimit(options: { windowMs: number; maxRequests: number; message?: string }) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const key = req.user?.uid || req.ip || 'anonymous';
    const now = Date.now();

    const record = userRequestCounts.get(key);

    if (!record || now > record.resetTime) {
      userRequestCounts.set(key, {
        count: 1,
        resetTime: now + options.windowMs,
      });
      return next();
    }

    if (record.count >= options.maxRequests) {
      const retryAfterSeconds = Math.ceil((record.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfterSeconds);
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: options.message || `Too many requests. Please wait ${retryAfterSeconds} seconds before trying again.`,
        },
      });
      return;
    }

    record.count += 1;
    next();
  };
}
