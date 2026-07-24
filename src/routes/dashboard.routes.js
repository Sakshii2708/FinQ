const express = require('express');
const router = express.Router();
const { 
  getDashboardSummary, 
  getIncomeVsExpenseChart, 
  getExpenseCategoriesBreakdown, 
  getTransactionsList 
} = require('../controllers/dashboard.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

router.use(authenticateJWT);

router.get('/summary', getDashboardSummary);
router.get('/income-vs-expense', getIncomeVsExpenseChart);
router.get('/expense-categories', getExpenseCategoriesBreakdown);
router.get('/transactions', getTransactionsList);

module.exports = router;
