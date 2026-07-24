const { calculateRiskScore, getFlaggedTransactions } = require('../services/risk.service');
const { successResponse } = require('../utils/responseFormatter');

/**
 * Get user risk & anomaly evaluation score
 */
async function getRiskScore(req, res, next) {
  try {
    const userId = req.user.id;
    const riskAssessment = await calculateRiskScore(userId);

    return successResponse(res, riskAssessment, 'Risk score calculated successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * Get transactions flagged as anomalies
 */
async function getFlaggedAnomalies(req, res, next) {
  try {
    const userId = req.user.id;
    const flagged = await getFlaggedTransactions(userId);

    return successResponse(res, {
      count: flagged.length,
      transactions: flagged
    }, 'Flagged anomaly transactions retrieved.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getRiskScore,
  getFlaggedAnomalies
};
