import { Request, Response, NextFunction } from 'express';

/**
 * Authentication middleware
 * Extracts user identity from request headers
 *
 * Current implementation: Mock authentication (for Phase 2)
 * TODO Phase 5: Implement real authentication (JWT, API key, or session cookies)
 */

// Extend Express Request type to include userId
declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/**
 * Mock authentication middleware
 * Extracts user ID from Authorization header or uses a default
 */
export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    // Extract from Authorization header: "Bearer <userId>"
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const userId = authHeader.substring(7);
      req.userId = userId;
    } else {
      // Default user for requests without authentication
      req.userId = 'default-user';
    }

    console.log(`[Auth] Authenticated user: ${req.userId}`);
    next();
  } catch (error) {
    console.error('[Auth] Authentication error:', error);
    res.status(401).json({ error: 'Authentication failed' });
  }
}

/**
 * Require authentication middleware
 * Returns 401 if no valid user ID
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.userId || req.userId === 'default-user') {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

// TODO Phase 5: Implement real authentication strategies
//
// export function authenticateJWT(req: Request, res: Response, next: NextFunction) {
//   const token = req.headers.authorization?.replace('Bearer ', '');
//   if (!token) {
//     return res.status(401).json({ error: 'No token provided' });
//   }
//
//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET!);
//     req.userId = decoded.userId;
//     next();
//   } catch (error) {
//     res.status(401).json({ error: 'Invalid token' });
//   }
// }
//
// export function authenticateApiKey(req: Request, res: Response, next: NextFunction) {
//   const apiKey = req.headers['x-api-key'];
//   if (!apiKey || !isValidApiKey(apiKey)) {
//     return res.status(401).json({ error: 'Invalid API key' });
//   }
//   req.userId = getUserIdFromApiKey(apiKey);
//   next();
// }
