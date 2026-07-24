const { PrismaClient } = require('@prisma/client');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();

/**
 * Get dashboard metrics summary
 */
async function getDashboardSummary(req, res, next) {
  try {
    const userId = req.user.id;

    const transactions = await prisma.transaction.findMany({
      where: { user_id: userId }
    });

    let totalCredits = 0;
    let totalDebits = 0;
    let currentMonthDebits = 0;

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    transactions.forEach((tx) => {
      if (tx.type === 'credit') {
        totalCredits += tx.amount;
      } else if (tx.type === 'debit') {
        totalDebits += tx.amount;

        const txDate = new Date(tx.date);
        if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
          currentMonthDebits += tx.amount;
        }
      }
    });

    const totalBalance = totalCredits - totalDebits;
    const netGrowth = totalBalance;
    const savingsRate = totalCredits > 0 ? ((totalBalance / totalCredits) * 100).toFixed(1) : 0;

    return successResponse(res, {
      total_balance: Number(totalBalance.toFixed(2)),
      monthly_spend: Number(currentMonthDebits.toFixed(2)),
      savings_rate_percent: Number(savingsRate),
      net_growth: Number(netGrowth.toFixed(2)),
      total_income: Number(totalCredits.toFixed(2)),
      total_expenses: Number(totalDebits.toFixed(2)),
      transaction_count: transactions.length
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get monthly aggregated income vs expense data for last 6 months
 */
async function getIncomeVsExpenseChart(req, res, next) {
  try {
    const userId = req.user.id;

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const transactions = await prisma.transaction.findMany({
      where: {
        user_id: userId,
        date: { gte: sixMonthsAgo }
      },
      orderBy: { date: 'asc' }
    });

    const monthlyMap = {};

    // Initialize 6 months structure
    for (let i = 0; i < 6; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - (5 - i));
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthLabel = d.toLocaleString('default', { month: 'short', year: 'numeric' });
      monthlyMap[key] = { month: monthLabel, income: 0, expense: 0, net_savings: 0 };
    }

    transactions.forEach((tx) => {
      const d = new Date(tx.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap[key]) {
        if (tx.type === 'credit') {
          monthlyMap[key].income += tx.amount;
        } else {
          monthlyMap[key].expense += tx.amount;
        }
        monthlyMap[key].net_savings = monthlyMap[key].income - monthlyMap[key].expense;
      }
    });

    const chartData = Object.values(monthlyMap).map(item => ({
      month: item.month,
      income: Number(item.income.toFixed(2)),
      expense: Number(item.expense.toFixed(2)),
      net_savings: Number(item.net_savings.toFixed(2))
    }));

    return successResponse(res, chartData);
  } catch (err) {
    next(err);
  }
}

/**
 * Get category-wise expense breakdown for donut chart
 */
async function getExpenseCategoriesBreakdown(req, res, next) {
  try {
    const userId = req.user.id;

    const debitTransactions = await prisma.transaction.findMany({
      where: { user_id: userId, type: 'debit' }
    });

    const categories = await prisma.category.findMany();
    const colorMap = {};
    categories.forEach(c => { colorMap[c.name] = c.color_code; });

    const breakdown = {};
    let totalExpense = 0;

    debitTransactions.forEach((tx) => {
      const cat = tx.category || 'Uncategorized';
      breakdown[cat] = (breakdown[cat] || 0) + tx.amount;
      totalExpense += tx.amount;
    });

    const result = Object.entries(breakdown).map(([category, amount]) => {
      const percentage = totalExpense > 0 ? ((amount / totalExpense) * 100).toFixed(1) : 0;
      return {
        category,
        amount: Number(amount.toFixed(2)),
        percentage: Number(percentage),
        color_code: colorMap[category] || '#95A5A6'
      };
    }).sort((a, b) => b.amount - a.amount);

    return successResponse(res, {
      total_expense: Number(totalExpense.toFixed(2)),
      categories: result
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get paginated transaction list with filters
 */
async function getTransactionsList(req, res, next) {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const { category, search, startDate, endDate, type, is_flagged } = req.query;

    const whereClause = { user_id: userId };

    if (category) {
      whereClause.category = category;
    }

    if (type) {
      whereClause.type = type;
    }

    if (is_flagged !== undefined) {
      whereClause.is_flagged = is_flagged === 'true';
    }

    if (search) {
      whereClause.description = { contains: search, mode: 'insensitive' };
    }

    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date.gte = new Date(startDate);
      if (endDate) whereClause.date.lte = new Date(endDate);
    }

    const [total, transactions] = await Promise.all([
      prisma.transaction.count({ where: whereClause }),
      prisma.transaction.findMany({
        where: whereClause,
        orderBy: { date: 'desc' },
        skip,
        take: limit
      })
    ]);

    return successResponse(res, {
      pagination: {
        total,
        page,
        limit,
        total_pages: Math.ceil(total / limit)
      },
      transactions
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboardSummary,
  getIncomeVsExpenseChart,
  getExpenseCategoriesBreakdown,
  getTransactionsList
};
