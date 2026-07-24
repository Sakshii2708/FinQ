const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'fia_super_secret_jwt_key_change_in_production_2026';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Register a new user
 */
async function register(req, res, next) {
  try {
    const { name, email, password, currency_preference, theme_preference } = req.body;

    if (!name || !email || !password) {
      return errorResponse(res, 'Name, email, and password are required fields.', 400);
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return errorResponse(res, 'A user with this email already exists.', 400);
    }

    const password_hash = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        name,
        email,
        password_hash,
        currency_preference: currency_preference || 'USD',
        theme_preference: theme_preference || 'dark'
      }
    });

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, name: newUser.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return successResponse(
      res,
      {
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          currency_preference: newUser.currency_preference,
          theme_preference: newUser.theme_preference,
          created_at: newUser.created_at
        },
        token
      },
      'User registered successfully.',
      201
    );
  } catch (err) {
    next(err);
  }
}

/**
 * Login user
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return errorResponse(res, 'Email and password are required.', 400);
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return errorResponse(res, 'Invalid email or password credentials.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return errorResponse(res, 'Invalid email or password credentials.', 401);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return successResponse(
      res,
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          currency_preference: user.currency_preference,
          theme_preference: user.theme_preference
        },
        token
      },
      'Login successful.'
    );
  } catch (err) {
    next(err);
  }
}

/**
 * Get current logged in user profile
 */
async function getMe(req, res, next) {
  try {
    const userId = req.user.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        currency_preference: true,
        theme_preference: true,
        created_at: true
      }
    });

    if (!user) {
      return errorResponse(res, 'User profile not found.', 404);
    }

    return successResponse(res, user, 'Profile retrieved successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe
};
