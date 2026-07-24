/**
 * Savings & Investment Simulation Module
 * Performs compound growth calculation locally with zero external API calls.
 */

function calculateSimulation({ monthly_income, monthly_expense, investment_percent, interest_rate, years }) {
  const income = parseFloat(monthly_income) || 0;
  const expense = parseFloat(monthly_expense) || 0;
  const invPercent = parseFloat(investment_percent) || 0;
  const baseRate = parseFloat(interest_rate) || 0;
  const durationYears = parseInt(years, 10) || 5;

  const netMonthlySurplus = Math.max(0, income - expense);
  const monthlyContribution = netMonthlySurplus * (invPercent / 100);

  const bestRate = baseRate + 2.0;
  const worstRate = Math.max(0, baseRate - 2.0);

  const annualProjections = [];
  let totalInvested = 0;

  let expectedBalance = 0;
  let bestBalance = 0;
  let worstBalance = 0;

  const monthlyExpectedRate = baseRate / 100 / 12;
  const monthlyBestRate = bestRate / 100 / 12;
  const monthlyWorstRate = worstRate / 100 / 12;

  for (let y = 1; y <= durationYears; y++) {
    for (let m = 1; m <= 12; m++) {
      totalInvested += monthlyContribution;

      expectedBalance = (expectedBalance + monthlyContribution) * (1 + monthlyExpectedRate);
      bestBalance = (bestBalance + monthlyContribution) * (1 + monthlyBestRate);
      worstBalance = (worstBalance + monthlyWorstRate) * (worstBalance + monthlyContribution) * (1 + monthlyWorstRate);
    }

    annualProjections.push({
      year: y,
      total_invested: Number(totalInvested.toFixed(2)),
      expected_case: Number(expectedBalance.toFixed(2)),
      best_case: Number(bestBalance.toFixed(2)),
      worst_case: Number(worstBalance.toFixed(2))
    });
  }

  return {
    summary: {
      monthly_income: income,
      monthly_expense: expense,
      monthly_investment: Number(monthlyContribution.toFixed(2)),
      investment_percent: invPercent,
      years: durationYears,
      total_principal_invested: Number(totalInvested.toFixed(2)),
      expected_final_amount: Number(expectedBalance.toFixed(2)),
      best_final_amount: Number(bestBalance.toFixed(2)),
      worst_final_amount: Number(worstBalance.toFixed(2)),
      rates: {
        expected: baseRate,
        best: bestRate,
        worst: worstRate
      }
    },
    yearly_projections: annualProjections
  };
}

module.exports = {
  calculateSimulation
};
