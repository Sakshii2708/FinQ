const { answerFinancialQuestion } = require('../services/groq.service');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

/**
 * Handle financial chat assistant requests using Groq API
 */
async function askChatAssistant(req, res, next) {
  try {
    const userId = req.user.id;
    const { question } = req.body;

    if (!question || typeof question !== 'string' || question.trim() === '') {
      return errorResponse(res, 'Please provide a valid question in the request body.', 400);
    }

    const response = await answerFinancialQuestion(userId, question.trim());

    return successResponse(res, response, 'AI response generated successfully.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  askChatAssistant
};
