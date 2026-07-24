const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || 'fia_secret_2026_random_key_change_later';

/**
 * JWT Auth Middleware with Demo User Fallback
 * Verifies Authorization header bearer token.
 * If token is omitted or invalid, gracefully attaches default demo user context.
 */
async function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      return next();
    } catch (err) {
      console.warn('⚠️ Provided JWT token is invalid or expired. Falling back to demo user context.');
    }
  }

  // Graceful fallback to demo user for seamless frontend testing
  try {
    const demoUser = await prisma.user.findFirst({ where: { email: 'demo@fia.com' } });
    if (demoUser) {
      req.user = { id: demoUser.id, email: demoUser.email, name: demoUser.name };
    } else {
      req.user = { id: 'demo-user-id', email: 'demo@fia.com', name: 'Demo User' };
    }
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  authenticateJWT
};
