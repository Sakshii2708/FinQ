const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Risk & Anomaly Detection Service
 * Evaluates spending volatility, anomalous transactions (>2x category/user average),
 * and savings rate trends strictly with local statistical algorithms.
 */
async function calculateRiskScore(userId) {
  const transactions = await prisma.transaction.findMany({
    where: { user_id: userId },
    orderBy: { date: 'asc' }
  });

  if (!transactions || transactions.length === 0) {
    return {
      score: 'Low',
      numeric_score: 15,
      factors: {
        volatility: 'Low (Insufficient data)',
        large_transactions_count: 0,
        savings_rate: 'N/A'
      },
      explanation: 'Insufficient transaction history to calculate comprehensive risk score.'
    };
  }

  // 1. Calculate Monthly Spending Volatility
  const monthlyDebits = {};
  let totalCredits = 0;
  let totalDebits = 0;

  transactions.forEach((tx) => {
    const monthKey = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, '0')}`;
    if (tx.type === 'debit') {
      monthlyDebits[monthKey] = (monthlyDebits[monthKey] || 0) + tx.amount;
      totalDebits += tx.amount;
    } else if (tx.type === 'credit') {
      totalCredits += tx.amount;
    }
  });

  const monthValues = Object.values(monthlyDebits);
  const avgMonthlySpend = monthValues.length > 0 ? monthValues.reduce((a, b) => a + b, 0) / monthValues.length : totalDebits;

  // Standard deviation of monthly spend
  let variance = 0;
  if (monthValues.length > 1) {
    variance = monthValues.reduce((sum, val) => sum + Math.pow(val - avgMonthlySpend, 2), 0) / monthValues.length;
  }
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = avgMonthlySpend > 0 ? (stdDev / avgMonthlySpend) : 0;

  // 2. Anomaly Detection (>2x average transaction amount)
  const debitTransactions = transactions.filter(t => t.type === 'debit');
  const avgTxAmount = debitTransactions.length > 0 ? (totalDebits / debitTransactions.length) : 0;

  const anomalousTransactions = debitTransactions.filter(t => t.amount > 2.0 * avgTxAmount);

  // 3. Savings Rate Trend
  const savingsRate = totalCredits > 0 ? ((totalCredits - totalDebits) / totalCredits) * 100 : 0;

  // 4. Synthesize Risk Level
  let riskPoints = 0;
  const factors = [];

  if (coefficientOfVariation > 0.4) {
    riskPoints += 35;
    factors.push('High spending volatility across months');
  } else if (coefficientOfVariation > 0.2) {
    riskPoints += 15;
    factors.push('Moderate spending volatility');
  }

  if (anomalousTransactions.length > 3) {
    riskPoints += 35;
    factors.push(`${anomalousTransactions.length} unusual large transactions detected (>2x average)`);
  } else if (anomalousTransactions.length > 0) {
    riskPoints += 15;
    factors.push(`${anomalousTransactions.length} transaction(s) exceed 2x average amount`);
  }

  if (savingsRate < 10) {
    riskPoints += 30;
    factors.push('Critically low savings rate (<10%)');
  } else if (savingsRate < 20) {
    riskPoints += 15;
    factors.push('Sub-optimal savings rate (10%-20%)');
  }

  let level = 'Low';
  if (riskPoints >= 60) level = 'High';
  else if (riskPoints >= 30) level = 'Medium';

  return {
    score: level,
    numeric_score: Math.min(100, riskPoints),
    metrics: {
      avg_monthly_spend: Number(avgMonthlySpend.toFixed(2)),
      volatility_coefficient: Number(coefficientOfVariation.toFixed(2)),
      anomalous_transactions_count: anomalousTransactions.length,
      savings_rate_percent: Number(savingsRate.toFixed(1))
    },
    risk_factors: factors,
    explanation: `Risk rating is ${level} based on ${factors.join(', ') || 'stable financial habits'}.`
  };
}

/**
 * Get anomalous flagged transactions for user review.
 */
async function getFlaggedTransactions(userId) {
  // Fetch transactions flagged in DB or violating >2x average
  const transactions = await prisma.transaction.findMany({
    where: { user_id: userId, type: 'debit' },
    orderBy: { date: 'desc' }
  });

  if (!transactions.length) return [];

  const totalAmount = transactions.reduce((acc, t) => acc + t.amount, 0);
  const avgAmount = totalAmount / transactions.length;

  // Filter explicitly flagged DB rows OR rows exceeding 2x category/user average
  const flagged = transactions.filter(t => t.is_flagged || t.amount > 2.0 * avgAmount);

  return flagged.map(t => ({
    ...t,
    is_flagged: true,
    flag_reason: t.flag_reason || `Transaction amount (${t.amount}) is >2x user average debit (${avgAmount.toFixed(2)})`
  }));
}

module.exports = {
  calculateRiskScore,
  getFlaggedTransactions
};
