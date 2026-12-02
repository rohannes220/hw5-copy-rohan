import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Signs an access token for an authenticated user. `sub` is the user's id.
export function signAccessToken({ sub, role }) {
  return jwt.sign({ role }, env.jwtSecret, {
    subject: sub,
    expiresIn: env.jwtExpiresIn,
  });
}

// Verifies a token's signature and expiry; throws if either check fails.
export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
}
