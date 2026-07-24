const { getGroqClient } = require('../config/groq');
const { PrismaClient } = require('@prisma/client');
const { calculateSimulation } = require('./simulation.service');
const prisma = new PrismaClient();

const GROQ_MODEL = 'llama-3.3-70b-versatile'; // Standard fast & powerful Groq model

/**
 * Generates financial insights using Groq API and caches in DB.
 * ONLY place Groq API is called. Zero PII transmitted.
 */
async function generateInsightsForUser(userId) {
  // Aggregate non-PII financial summary
  const transactions = await prisma.transaction.findMany({
    where: { user_id: userId }
  });

  let totalIncome = 0;
  let totalExpense = 0;
  const categoryTotals = {};

  transactions.forEach((tx) => {
    if (tx.type === 'credit') {
      totalIncome += tx.amount;
    } else {
      totalExpense += tx.amount;
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    }
  });

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : 0;

  const summaryContext = {
    total_income: totalIncome.toFixed(2),
    total_expense: totalExpense.toFixed(2),
    net_savings: netSavings.toFixed(2),
    savings_rate_percent: `${savingsRate}%`,
    top_expense_categories: categoryTotals
  };

  const groq = getGroqClient();
  let aiText = '';

  try {
    const response = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are FIA (Financial Intelligence Agent), a friendly financial advisor. Generate 2 short, highly actionable financial tips or alerts based strictly on the user summary provided. Keep total text under 150 words. Do not make up facts.'
        },
        {
          role: 'user',
          content: `Here is the user's financial summary: ${JSON.stringify(summaryContext)}`
        }
      ],
      model: GROQ_MODEL,
      temperature: 0.5,
      max_tokens: 300
    });

    aiText = response.choices[0]?.message?.content || 'Consider reviewing your monthly subscription spending to optimize net savings.';
  } catch (err) {
    console.error('Groq API Error in generateInsightsForUser:', err.message);
    aiText = `Based on your current transaction history, your net savings rate is ${savingsRate}%. Focus on reducing non-essential expenditure in high categories like ${Object.keys(categoryTotals)[0] || 'Shopping'}.`;
  }

  // Cache result in DB
  const insightRecord = await prisma.aiInsight.create({
    data: {
      user_id: userId,
      insight_text: aiText,
      insight_type: 'tip',
      related_data: summaryContext
    }
  });

  return insightRecord;
}

/**
 * Handles conversational Q&A via Groq API.
 * Detects calculation requests, executes local simulation logic, and incorporates results into prompt.
 */
async function answerFinancialQuestion(userId, question) {
  if (!question || typeof question !== 'string') {
    throw new Error('Question string is required.');
  }

  const isSimulationQuery = /save|invest|growth|interest|5 years|10 years|scenario|future balance/i.test(question);
  let simulationContext = null;

  if (isSimulationQuery) {
    // Extract potential numbers from question or use defaults
    const numbers = question.match(/\d+/g) || [];
    const monthlyInv = numbers[0] ? parseFloat(numbers[0]) : 500;
    const yearsVal = numbers[1] ? parseInt(numbers[1], 10) : 5;

    // Run local math calculation first!
    simulationContext = calculateSimulation({
      monthly_income: monthlyInv * 2,
      monthly_expense: monthlyInv,
      investment_percent: 50,
      interest_rate: 8,
      years: yearsVal
    });
  }

  // Fetch recent summary for context
  const txSummary = await prisma.transaction.groupBy({
    by: ['type'],
    where: { user_id: userId },
    _sum: { amount: true }
  });

  const groq = getGroqClient();
  let systemPrompt = 'You are FIA (Financial Intelligence Agent), an expert AI financial co-pilot. Provide concise, clear, and empathetic guidance to the user.';
  
  if (simulationContext) {
    systemPrompt += ` Incorporate these local simulation calculation results in your response: Expected Final Balance: $${simulationContext.summary.expected_final_amount}, Best Case: $${simulationContext.summary.best_final_amount}, Worst Case: $${simulationContext.summary.worst_final_amount}.`;
  }

  try {
    const response = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `User Question: "${question}". Financial Aggregates: ${JSON.stringify(txSummary)}` }
      ],
      model: GROQ_MODEL,
      temperature: 0.6,
      max_tokens: 450
    });

    return {
      question,
      answer: response.choices[0]?.message?.content || 'I evaluated your question against your financial portfolio.',
      simulation_run: Boolean(simulationContext),
      simulation_details: simulationContext ? simulationContext.summary : null
    };
  } catch (err) {
    console.error('Groq API Error in answerFinancialQuestion:', err.message);
    
    // Fallback response if Groq API key is unconfigured or rate limited
    if (simulationContext) {
      return {
        question,
        answer: `Based on local compound interest calculations, if you invest $${simulationContext.summary.monthly_investment}/month for ${simulationContext.summary.years} years at an expected 8% annual return, your portfolio is projected to grow to $${simulationContext.summary.expected_final_amount} (Best Case: $${simulationContext.summary.best_final_amount}, Worst Case: $${simulationContext.summary.worst_final_amount}).`,
        simulation_run: true,
        simulation_details: simulationContext.summary
      };
    }

    return {
      question,
      answer: 'FIA Assistant is currently operating in offline mode. Please ensure your GROQ_API_KEY environment variable is configured.',
      simulation_run: false,
      simulation_details: null
    };
  }
}

module.exports = {
  generateInsightsForUser,
  answerFinancialQuestion
};
