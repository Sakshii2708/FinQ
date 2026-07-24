const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();

/**
 * Update user preferences (currency, theme)
 */
async function updateSettings(req, res, next) {
  try {
    const userId = req.user.id;
    const { currency_preference, theme_preference } = req.body;

    if (!currency_preference && !theme_preference) {
      return errorResponse(res, 'At least one setting parameter (currency_preference or theme_preference) must be provided.', 400);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(currency_preference && { currency_preference }),
        ...(theme_preference && { theme_preference })
      },
      select: {
        id: true,
        name: true,
        email: true,
        currency_preference: true,
        theme_preference: true
      }
    });

    return successResponse(res, updatedUser, 'Settings updated successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * Delete all uploaded statements & transactions, reset user data to demo mode
 */
async function resetUserData(req, res, next) {
  try {
    const userId = req.user.id;

    // Delete user transactions, statements, simulations, ai_insights
    await prisma.$transaction([
      prisma.transaction.deleteMany({ where: { user_id: userId } }),
      prisma.statement.deleteMany({ where: { user_id: userId } }),
      prisma.simulation.deleteMany({ where: { user_id: userId } }),
      prisma.aiInsight.deleteMany({ where: { user_id: userId } })
    ]);

    return successResponse(res, null, 'User data reset successfully. Cleared all custom uploaded statements and transactions.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  updateSettings,
  resetUserData
};
