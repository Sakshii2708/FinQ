const { generateInsightsForUser } = require('../services/groq.service');
const { successResponse } = require('../utils/responseFormatter');

/**
 * Generate & cache AI insights via Groq API
 */
async function getGeneratedInsights(req, res, next) {
  try {
    const userId = req.user.id;
    const insightRecord = await generateInsightsForUser(userId);

    return successResponse(res, insightRecord, 'AI insights generated successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getGeneratedInsights
};
