import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_issueflow_secret_key';
}

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(\S+)$/i);
    const token = match?.[1];

    if (!token) {
      return res.status(401).json({ error: 'Authentication token is missing' });
    }

    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] });
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ error: 'User account no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ error: 'Invalid authentication token' });
  }
}
