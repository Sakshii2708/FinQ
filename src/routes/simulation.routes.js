const express = require('express');
const router = express.Router();
const { 
  runSimulation, 
  saveSimulation, 
  getSavedSimulations, 
  deleteSimulation 
} = require('../controllers/simulation.controller');
const { authenticateJWT } = require('../middleware/auth.middleware');

router.use(authenticateJWT);

router.post('/run', runSimulation);
router.post('/save', saveSimulation);
router.get('/', getSavedSimulations);
router.delete('/:id', deleteSimulation);

module.exports = router;
