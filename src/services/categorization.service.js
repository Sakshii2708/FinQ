const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Local Categorization Engine
 * Matches transaction descriptions against stored category keyword patterns.
 * Zero external API calls.
 */
async function autoCategorizeTransaction(description) {
  if (!description || typeof description !== 'string') {
    return { category: 'Uncategorized', is_auto_categorized: false };
  }

  const cleanDesc = description.toLowerCase().trim();
  const categories = await prisma.category.findMany();

  for (const cat of categories) {
    if (cat.name === 'Uncategorized') continue;

    const patterns = Array.isArray(cat.keyword_patterns) ? cat.keyword_patterns : [];
    for (const pattern of patterns) {
      if (cleanDesc.includes(String(pattern).toLowerCase())) {
        return {
          category: cat.name,
          is_auto_categorized: true
        };
      }
    }
  }

  return {
    category: 'Uncategorized',
    is_auto_categorized: false
  };
}

/**
 * Batch auto-categorize multiple transaction objects.
 */
async function categorizeBatch(transactions) {
  const categories = await prisma.category.findMany();
  
  return transactions.map((tx) => {
    const cleanDesc = (tx.description || '').toLowerCase().trim();
    let matchedCategory = 'Uncategorized';
    let isAuto = false;

    for (const cat of categories) {
      if (cat.name === 'Uncategorized') continue;
      const patterns = Array.isArray(cat.keyword_patterns) ? cat.keyword_patterns : [];
      if (patterns.some(p => cleanDesc.includes(String(p).toLowerCase()))) {
        matchedCategory = cat.name;
        isAuto = true;
        break;
      }
    }

    return {
      ...tx,
      category: matchedCategory,
      is_auto_categorized: isAuto
    };
  });
}

module.exports = {
  autoCategorizeTransaction,
  categorizeBatch
};
