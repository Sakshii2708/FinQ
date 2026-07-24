# Financial Intelligence Agent (FIA) - Backend API

A complete, production-ready Node.js & Express REST API for **Financial Intelligence Agent (FIA)** — a fintech dashboard that analyzes financial data, parses bank statements, performs savings/investment simulations, and delivers AI insights via Groq API.

> 🔒 **Strict External API Policy**: The **ONLY** external API integrated in this project is the **Groq API** (used exclusively for AI insight tips and conversational Q&A). All statement parsing (PDF/CSV/Excel), expense categorization, financial calculations, volatility metrics, and risk scoring are handled strictly by **localExpress services**.

---

## 🛠️ Tech Stack

- **Runtime**: Node.js & Express.js
- **Database**: PostgreSQL with Prisma ORM
- **File Parsing**: `xlsx`, `papaparse`, `pdf-parse`
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs` password hashing
- **AI/LLM Provider**: Groq API (`@groq/groq-sdk` with `llama-3.3-70b-versatile`)
- **Security & Validation**: `express-rate-limit`, `multer` (10MB max limit, format filters), `cors`

---

## 📂 Project Structure

```
/fia-backend
├── /prisma
│   ├── schema.prisma            # Prisma schema models (users, statements, transactions, etc.)
│   └── seed.js                  # Database seeder (default categories & sample transactions)
├── /src
│   ├── /config
│   │   └── groq.js              # Groq SDK client instance
│   ├── /controllers
│   │   ├── auth.controller.js       # Register, login, me
│   │   ├── statement.controller.js  # Upload, status, parsing, transaction edits
│   │   ├── dashboard.controller.js  # Aggregations, charts, filtered list
│   │   ├── simulation.controller.js # Growth math, save/manage scenarios
│   │   ├── risk.controller.js       # Volatility scoring & anomaly detection
│   │   ├── insights.controller.js   # Groq AI tips generator
│   │   ├── chat.controller.js       # Groq AI financial chat assistant
│   │   └── settings.controller.js   # User preferences & data reset
│   ├── /middleware
│   │   ├── auth.middleware.js       # JWT guard
│   │   ├── upload.middleware.js     # Multer 10MB file handler
│   │   ├── rateLimit.middleware.js  # Rate limits for AI endpoints
│   │   └── errorHandler.middleware.js # Global error handler
│   ├── /routes                  # Router definitions for each endpoint module
│   ├── /services
│   │   ├── parsing.service.js       # PDF/CSV/Excel parser engine
│   │   ├── categorization.service.js# Local keyword pattern matcher
│   │   ├── simulation.service.js    # Compound growth calculator (+2%, base, -2%)
│   │   ├── risk.service.js          # Volatility & >2x avg anomaly engine
│   │   └── groq.service.js          # Groq LLM integration
│   ├── /utils                   # Parser helpers, date normalizer, formatters
│   ├── app.js                   # Express application setup
│   └── server.js                # Server entry point
├── /uploads                     # Temporary local file storage
├── .env.example                 # Environment configuration template
├── .env                         # Active environment variables
└── package.json
```

---

## 🗄️ Database Schema Summary

1. **`users`**: `id`, `name`, `email`, `password_hash`, `currency_preference`, `theme_preference`, `created_at`
2. **`statements`**: `id`, `user_id`, `filename`, `file_type`, `upload_date`, `status`, `total_transactions`
3. **`transactions`**: `id`, `user_id`, `statement_id`, `date`, `description`, `amount`, `type`, `category`, `is_auto_categorized`, `is_flagged`, `flag_reason`, `created_at`
4. **`categories`**: `id`, `name`, `keyword_patterns` (JSON array), `color_code`
5. **`simulations`**: `id`, `user_id`, `name`, `monthly_income`, `monthly_expense`, `investment_percent`, `interest_rate`, `years`, `projected_result` (JSON), `created_at`
6. **`ai_insights`**: `id`, `user_id`, `insight_text`, `insight_type`, `related_data` (JSON), `created_at`

---

## 🚀 Quick Start Guide

### 1. Install Dependencies
```bash
cd C:\Users\saksh\.gemini\antigravity\scratch\fia-backend
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and Groq API key:
```env
PORT=5000
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/fiadb?schema=public"
JWT_SECRET="fia_super_secret_jwt_key_change_in_production_2026"
GROQ_API_KEY="gsk_your_groq_api_key_here"
```

### 3. Generate Prisma Client & Migrate Database
```bash
npx prisma generate
npx prisma db push
```

### 4. Seed Default Categories & Demo Data
```bash
npm run prisma:seed
```

### 5. Start Development Server
```bash
npm run dev
```
The server will run on `http://localhost:5000`.

---

## 📡 API Endpoint Overview

### 🔑 Authentication
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login user & obtain JWT
- `GET /api/auth/me` — Fetch current user profile

### 📄 Statements & Transactions Parsing
- `POST /api/statements/upload` — Upload PDF/CSV/XLSX file (Multipart form-data, max 10MB)
- `GET /api/statements/:id/status` — Check parsing status
- `GET /api/statements/:id/transactions` — Get parsed transactions for review
- `PATCH /api/statements/transactions/:id` — Correct category or transaction details
- `POST /api/statements/:id/confirm` — Set statement as active dataset
- `DELETE /api/statements/:id` — Clear uploaded statement & reset data

### 📊 Dashboard & Aggregations
- `GET /api/dashboard/summary` — Total balance, monthly spend, savings rate, net growth
- `GET /api/dashboard/income-vs-expense` — Last 6 months aggregated data for bar/line charts
- `GET /api/dashboard/expense-categories` — Category breakdown for donut chart
- `GET /api/dashboard/transactions` — Paginated transactions with date/category/search filters

### 📈 Investment Simulation
- `POST /api/simulations/run` — Run local compound growth calculation (Best +2%, Expected, Worst -2%)
- `POST /api/simulations/save` — Save named simulation scenario
- `GET /api/simulations` — List saved scenarios
- `DELETE /api/simulations/:id` — Delete scenario

### ⚠️ Risk & Anomaly Detection
- `GET /api/risk/score` — Compute risk level (Low/Medium/High) based on volatility & savings rate
- `GET /api/risk/flagged-transactions` — Retrieve anomalous transactions (>2x average amount)

### 🤖 AI Insights & Chat (Groq API strictly)
- `GET /api/insights/generate` — Generate non-PII financial advice tips via Groq
- `POST /api/chat/ask` — Conversational assistant (runs local math first for investment queries before prompting Groq)

### ⚙️ Settings
- `PATCH /api/settings` — Update currency and theme preferences
- `POST /api/settings/reset-data` — Clear custom transactions/statements and revert to clean slate
