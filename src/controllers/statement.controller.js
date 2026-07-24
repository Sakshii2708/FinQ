const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');
const { parseFile } = require('../services/parsing.service');
const { autoCategorizeTransaction } = require('../services/categorization.service');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

const prisma = new PrismaClient();

/**
 * Upload statement file (PDF/CSV/XLSX)
 */
async function uploadStatementFile(req, res, next) {
  try {
    if (!req.file) {
      return errorResponse(res, 'No file uploaded. Please attach a valid PDF, CSV, or Excel file.', 400);
    }

    const userId = req.user.id;
    const file = req.file;
    const fileExt = path.extname(file.originalname).replace('.', '').toLowerCase();

    // Create initial statement record in DB
    const statement = await prisma.statement.create({
      data: {
        user_id: userId,
        filename: file.originalname,
        file_type: fileExt,
        status: 'processing',
        total_transactions: 0
      }
    });

    // Run parsing logic
    try {
      const parsedTransactions = await parseFile(file.path, fileExt);

      // Save transactions into DB tied to this statement
      for (const tx of parsedTransactions) {
        await prisma.transaction.create({
          data: {
            user_id: userId,
            statement_id: statement.id,
            date: tx.date,
            description: tx.description,
            amount: tx.amount,
            type: tx.type,
            category: tx.category,
            is_auto_categorized: tx.is_auto_categorized,
            is_flagged: tx.is_flagged,
            flag_reason: tx.flag_reason
          }
        });
      }

      // Update statement status
      const updatedStatement = await prisma.statement.update({
        where: { id: statement.id },
        data: {
          status: 'parsed',
          total_transactions: parsedTransactions.length
        }
      });

      return successResponse(
        res,
        {
          statement_id: updatedStatement.id,
          status: updatedStatement.status,
          filename: updatedStatement.filename,
          file_type: updatedStatement.file_type,
          total_transactions: updatedStatement.total_transactions
        },
        'Statement uploaded and parsed successfully.',
        201
      );
    } catch (parseErr) {
      console.error('Error during file parsing:', parseErr);
      await prisma.statement.update({
        where: { id: statement.id },
        data: { status: 'failed' }
      });
      return errorResponse(res, `Failed to parse uploaded statement: ${parseErr.message}`, 422);
    } finally {
      // Remove temporary uploaded file
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
    }
  } catch (err) {
    next(err);
  }
}

/**
 * Check parsing status of statement
 */
async function getStatementStatus(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const statement = await prisma.statement.findFirst({
      where: { id, user_id: userId }
    });

    if (!statement) {
      return errorResponse(res, 'Statement not found.', 404);
    }

    return successResponse(res, {
      statement_id: statement.id,
      status: statement.status,
      filename: statement.filename,
      total_transactions: statement.total_transactions,
      upload_date: statement.upload_date
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get parsed transactions for a statement
 */
async function getStatementTransactions(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const transactions = await prisma.transaction.findMany({
      where: { statement_id: id, user_id: userId },
      orderBy: { date: 'desc' }
    });

    return successResponse(res, {
      statement_id: id,
      count: transactions.length,
      transactions
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Manually update transaction category/details
 */
async function updateTransaction(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { category, description, amount, type } = req.body;

    const existing = await prisma.transaction.findFirst({
      where: { id, user_id: userId }
    });

    if (!existing) {
      return errorResponse(res, 'Transaction not found or unauthorized.', 404);
    }

    const updated = await prisma.transaction.update({
      where: { id },
      data: {
        category: category !== undefined ? category : existing.category,
        description: description !== undefined ? description : existing.description,
        amount: amount !== undefined ? parseFloat(amount) : existing.amount,
        type: type !== undefined ? type : existing.type,
        is_auto_categorized: category ? false : existing.is_auto_categorized
      }
    });

    return successResponse(res, updated, 'Transaction updated successfully.');
  } catch (err) {
    next(err);
  }
}

/**
 * Confirm parsed dataset
 */
async function confirmStatement(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const statement = await prisma.statement.findFirst({
      where: { id, user_id: userId }
    });

    if (!statement) {
      return errorResponse(res, 'Statement not found.', 404);
    }

    const updated = await prisma.statement.update({
      where: { id },
      data: { status: 'parsed' }
    });

    return successResponse(res, updated, 'Statement confirmed and set to active dataset.');
  } catch (err) {
    next(err);
  }
}

/**
 * Delete uploaded statement and its transactions
 */
async function deleteStatement(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const statement = await prisma.statement.findFirst({
      where: { id, user_id: userId }
    });

    if (!statement) {
      return errorResponse(res, 'Statement not found.', 404);
    }

    // Delete associated transactions
    await prisma.transaction.deleteMany({
      where: { statement_id: id }
    });

    // Delete statement
    await prisma.statement.delete({
      where: { id }
    });

    return successResponse(res, null, 'Statement and associated transactions deleted.');
  } catch (err) {
    next(err);
  }
}

module.exports = {
  uploadStatementFile,
  getStatementStatus,
  getStatementTransactions,
  updateTransaction,
  confirmStatement,
  deleteStatement
};
