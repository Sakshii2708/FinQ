const express = require('express');
const cors = require('cors');
const errorHandler = require('./middleware/errorHandler.middleware');

// Import original routes (kept for backward compatibility)
const authRoutes = require('./routes/auth.routes');
const statementRoutes = require('./routes/statement.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const simulationRoutes = require('./routes/simulation.routes');
const riskRoutes = require('./routes/risk.routes');
const insightsRoutes = require('./routes/insights.routes');
const chatRoutes = require('./routes/chat.routes');
const settingsRoutes = require('./routes/settings.routes');

// Import frontend-contract routes (exact paths the frontend expects)
const frontendRoutes = require('./routes/frontend.routes');

const app = express();

// CORS — allow the frontend dev server at localhost:8080
app.use(cors({
  origin: [
    'http://localhost:8080',
    'http://127.0.0.1:8080',
    'http://localhost:5173',   // Vite default
    'http://localhost:3000'    // CRA / Next default
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    service: 'Financial Intelligence Agent (FIA) API',
    timestamp: new Date().toISOString()
  });
});

// ── Frontend-contract routes (mounted at /api) ──
// These are the exact paths the frontend calls:
//   POST /api/parse-statement
//   GET  /api/transactions
//   PUT  /api/transactions/:id
//   POST /api/transactions/confirm
//   POST /api/reset-demo
//   POST /api/insights
//   POST /api/simulate
app.use('/api', frontendRoutes);

// ── Original routes (kept for backward compatibility & admin use) ──
app.use('/api/auth', authRoutes);
app.use('/api/statements', statementRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/simulations', simulationRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/settings', settingsRoutes);

// Global Error Handler Middleware
app.use(errorHandler);

module.exports = app;
