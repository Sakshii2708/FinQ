const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { uploadStatement } = require('../middleware/upload.middleware');
const { uploadStatementFile, updateTransaction, confirmStatement } = require('../controllers/statement.controller');
const { getTransactionsList } = require('../controllers/dashboard.controller');
const { resetUserData } = require('../controllers/settings.controller');
const { runSimulation } = require('../controllers/simulation.controller');
const { generateInsightsForUser, answerFinancialQuestion } = require('../services/groq.service');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();

// All frontend routes require auth (with demo-user fallback)
router.use(authenticateJWT);

// ─────────────────────────────────────────────────
// 1. POST /api/parse-statement
//    Alias for statement upload + parse
// ─────────────────────────────────────────────────
router.post('/parse-statement', uploadStatement.single('file'), uploadStatementFile);

// ─────────────────────────────────────────────────
// 2. GET /api/transactions
//    Returns the active transaction dataset (paginated, filterable)
// ─────────────────────────────────────────────────
router.get('/transactions', getTransactionsList);

// ─────────────────────────────────────────────────
// 3. PUT /api/transactions/:id
//    Inline edit a single transaction
// ─────────────────────────────────────────────────
router.put('/transactions/:id', updateTransaction);

// ─────────────────────────────────────────────────
// 4. POST /api/transactions/confirm
//    Confirm the most recent parsed statement's transaction set
// ─────────────────────────────────────────────────
router.post('/transactions/confirm', async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Find the most recent statement for this user
    const latestStatement = await prisma.statement.findFirst({
      where: { user_id: userId },
      orderBy: { upload_date: 'desc' }
    });

    if (!latestStatement) {
      return errorResponse(res, 'No statement found to confirm.', 404);
    }

    const updated = await prisma.statement.update({
      where: { id: latestStatement.id },
      data: { status: 'parsed' }
    });

    return successResponse(res, updated, 'Statement confirmed and set to active dataset.');
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────
// 5. POST /api/reset-demo
//    Revert user to demo/mock mode (clear all custom data)
// ─────────────────────────────────────────────────
router.post('/reset-demo', resetUserData);

// ─────────────────────────────────────────────────
// 6. POST /api/insights
//    Accepts { question } in body. If a question is provided,
//    runs the chat assistant (with local simulation detection).
//    If no question, generates cached AI financial tips.
// ─────────────────────────────────────────────────
router.post('/insights', async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { question } = req.body;

    if (question && typeof question === 'string' && question.trim() !== '') {
      // Chat-style: answer the user's financial question via Groq
      const chatResponse = await answerFinancialQuestion(userId, question.trim());
      return successResponse(res, chatResponse, 'AI response generated successfully.');
    }

    // No question provided — generate general spending tips
    const insightRecord = await generateInsightsForUser(userId);
    return successResponse(res, insightRecord, 'AI insights generated successfully.');
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────
// 7. POST /api/simulate
//    Run compound interest projection
// ─────────────────────────────────────────────────
router.post('/simulate', runSimulation);

module.exports = router;
