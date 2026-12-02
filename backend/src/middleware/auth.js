import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

// Reads a Bearer token from the Authorization header and sets req.user = { id, role }.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new AppError('Invalid or expired token', 401));
  }
}

// Allows only authenticated users with the given role. Use after requireAuth.
export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (req.user.role !== role) {
      return next(new AppError('Forbidden', 403));
    }
    return next();
  };
}
