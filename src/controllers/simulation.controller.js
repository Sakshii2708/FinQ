const { PrismaClient } = require('@prisma/client');
const { calculateSimulation } = require('../services/simulation.service');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();

/**
 * Run compound interest financial simulation
 */
async function runSimulation(req, res, next) {
  try {
    const { monthly_income, monthly_expense, investment_percent, interest_rate, years } = req.body;

    if (monthly_income === undefined || monthly_expense === undefined || investment_percent === undefined || interest_rate === undefined || years === undefined) {
      return errorResponse(res, 'All parameters (monthly_income, monthly_expense, investment_percent, interest_rate, years) are required.', 400);
    }

    const result = calculateSimulation({
      monthly_income,
      monthly_expense,
      investment_percent,
      interest_rate,
      years
    });

    return successResponse(res, result, 'Simulation projection calculated successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * Save named simulation scenario
 */
async function saveSimulation(req, res, next) {
  try {
    const userId = req.user.id;
    const { name, monthly_income, monthly_expense, investment_percent, interest_rate, years } = req.body;

    if (!name) {
      return errorResponse(res, 'Scenario name is required.', 400);
    }

    const projection = calculateSimulation({
      monthly_income,
      monthly_expense,
      investment_percent,
      interest_rate,
      years
    });

    const saved = await prisma.simulation.create({
      data: {
        user_id: userId,
        name,
        monthly_income: parseFloat(monthly_income),
        monthly_expense: parseFloat(monthly_expense),
        investment_percent: parseFloat(investment_percent),
        interest_rate: parseFloat(interest_rate),
        years: parseInt(years, 10),
        projected_result: projection
      }
    });

    return successResponse(res, saved, 'Simulation scenario saved successfully.', 201);
  } catch (err) {
    next(err);
  }
}

/**
 * Get all saved simulations for current user
 */
async function getSavedSimulations(req, res, next) {
  try {
    const userId = req.user.id;

    const simulations = await prisma.simulation.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' }
    });

    return successResponse(res, simulations);
  } catch (err) {
    next(err);
  }
}

/**
 * Delete saved simulation
 */
async function deleteSimulation(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const existing = await prisma.simulation.findFirst({
      where: { id, user_id: userId }
    });

    if (!existing) {
      return errorResponse(res, 'Simulation scenario not found.', 404);
    }

    await prisma.simulation.delete({ where: { id } });

    return successResponse(res, null, 'Simulation scenario deleted.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  runSimulation,
  saveSimulation,
  getSavedSimulations,
  deleteSimulation
};
