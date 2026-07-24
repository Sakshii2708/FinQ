const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  {
    name: 'Food & Dining',
    color_code: '#FF5733',
    keyword_patterns: ['swiggy', 'zomato', 'restaurant', 'mcdonalds', 'starbucks', 'cafe', 'food', 'dining', 'dominos', 'grocery', 'supermarket', 'dunkin']
  },
  {
    name: 'Transport',
    color_code: '#3357FF',
    keyword_patterns: ['uber', 'ola', 'metro', 'fuel', 'petrol', 'diesel', 'shell', 'parking', 'cab', 'transit', 'airline', 'flight', 'railway']
  },
  {
    name: 'Housing',
    color_code: '#33FF57',
    keyword_patterns: ['rent', 'landlord', 'mortgage', 'housing', 'society', 'maintenance', 'apartment', 'realty']
  },
  {
    name: 'Investments',
    color_code: '#F39C12',
    keyword_patterns: ['zerodha', 'groww', 'coinbase', 'binance', 'mutual fund', 'sip', 'stocks', 'equity', 'bond', 'investment', 'etf', 'vanguard']
  },
  {
    name: 'Subscriptions',
    color_code: '#9B59B6',
    keyword_patterns: ['netflix', 'spotify', 'prime', 'apple', 'google play', 'youtube', 'hbo', 'disney', 'chatgpt', 'openai', 'github', 'notion']
  },
  {
    name: 'Shopping',
    color_code: '#E91E63',
    keyword_patterns: ['amazon', 'flipkart', 'myntra', 'zara', 'nike', 'adidas', 'target', 'walmart', 'mall', 'store', 'retail']
  },
  {
    name: 'Utilities',
    color_code: '#00BCD4',
    keyword_patterns: ['electricity', 'water', 'gas', 'internet', 'wifi', 'broadband', 'airtel', 'jio', 'power', 'utility']
  },
  {
    name: 'Healthcare',
    color_code: '#2ECC71',
    keyword_patterns: ['pharmacy', 'hospital', 'doctor', 'clinic', 'medical', 'medicine', 'lab', 'dental', 'health']
  },
  {
    name: 'Income',
    color_code: '#1ABC9C',
    keyword_patterns: ['salary', 'payroll', 'stipend', 'freelance', 'dividend', 'interest income', 'refund', 'cashback', 'bonus']
  },
  {
    name: 'Uncategorized',
    color_code: '#95A5A6',
    keyword_patterns: []
  }
];

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Seed Categories
  for (const cat of DEFAULT_CATEGORIES) {
    await prisma.category.upsert({
      where: { name: cat.name },
      update: {
        keyword_patterns: cat.keyword_patterns,
        color_code: cat.color_code
      },
      create: {
        name: cat.name,
        keyword_patterns: cat.keyword_patterns,
        color_code: cat.color_code
      }
    });
  }
  console.log('✅ Categories seeded successfully.');

  // 2. Seed Demo User
  const demoEmail = 'demo@fia.com';
  const hashedPassword = await bcrypt.hash('DemoUser123!', 10);

  const user = await prisma.user.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: 'Demo Financial User',
      email: demoEmail,
      password_hash: hashedPassword,
      currency_preference: 'USD',
      theme_preference: 'dark'
    }
  });

  console.log(`✅ Demo user seeded: ${user.email} (ID: ${user.id})`);

  // 3. Seed Demo Statement & Sample Mock Transactions
  const existingStatement = await prisma.statement.findFirst({
    where: { user_id: user.id, filename: 'demo_bank_statement.csv' }
  });

  if (!existingStatement) {
    const statement = await prisma.statement.create({
      data: {
        user_id: user.id,
        filename: 'demo_bank_statement.csv',
        file_type: 'csv',
        status: 'parsed',
        total_transactions: 8
      }
    });

    const now = new Date();
    const mockTxData = [
      {
        date: new Date(now.getFullYear(), now.getMonth(), 1),
        description: 'Employer Payroll Salary Deposit',
        amount: 5500.0,
        type: 'credit',
        category: 'Income',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 3),
        description: 'Apartment Monthly Rent Payment',
        amount: 1800.0,
        type: 'debit',
        category: 'Housing',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 5),
        description: 'Swiggy Food Delivery Order #9213',
        amount: 34.5,
        type: 'debit',
        category: 'Food & Dining',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 7),
        description: 'Zerodha Mutual Fund SIP Investment',
        amount: 800.0,
        type: 'debit',
        category: 'Investments',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 10),
        description: 'Netflix Monthly Premium Subscription',
        amount: 19.99,
        type: 'debit',
        category: 'Subscriptions',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 12),
        description: 'Uber Ride to Downtown Tech Office',
        amount: 28.4,
        type: 'debit',
        category: 'Transport',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 15),
        description: 'Electricity & Utility Power Bill',
        amount: 145.0,
        type: 'debit',
        category: 'Utilities',
        is_auto_categorized: true
      },
      {
        date: new Date(now.getFullYear(), now.getMonth(), 18),
        description: 'Unrecognized Electronic Store Charge',
        amount: 650.0,
        type: 'debit',
        category: 'Uncategorized',
        is_auto_categorized: false,
        is_flagged: true,
        flag_reason: 'Amount significantly above average for uncategorized transaction'
      }
    ];

    for (const tx of mockTxData) {
      await prisma.transaction.create({
        data: {
          user_id: user.id,
          statement_id: statement.id,
          ...tx
        }
      });
    }

    console.log('✅ Demo transactions seeded successfully.');
  }

  console.log('🎉 Database seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
