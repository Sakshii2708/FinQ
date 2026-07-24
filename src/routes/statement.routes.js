const express = require('express');
const router = express.Router();
const { 
  uploadStatementFile, 
  getStatementStatus, 
  getStatementTransactions, 
  updateTransaction, 
  confirmStatement, 
  deleteStatement 
} = require('../controllers/statement.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');
const { uploadStatement } = require('../middleware/upload.middleware');

router.use(authenticateJWT);

// Statement Upload & Parsing
router.post('/upload', uploadStatement.single('file'), uploadStatementFile);
router.get('/:id/status', getStatementStatus);
router.get('/:id/transactions', getStatementTransactions);
router.patch('/transactions/:id', updateTransaction);
router.post('/:id/confirm', confirmStatement);
router.delete('/:id', deleteStatement);

module.exports = router;
