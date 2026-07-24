/**
 * Parser Helpers
 * Implements column fuzzy matching for CSV/Excel files and line-by-line regex extraction for PDF text.
 */

// Possible header variations in bank statements
const COLUMN_ALIASES = {
  date: ['date', 'txn date', 'transaction date', 'posting date', 'value date', 'dt'],
  description: ['description', 'narration', 'particulars', 'remarks', 'details', 'payee', 'transaction details'],
  debit: ['debit', 'withdrawal', 'dr', 'debit amount', 'out', 'expense'],
  credit: ['credit', 'deposit', 'cr', 'credit amount', 'in', 'income'],
  amount: ['amount', 'txn amount', 'sum', 'total'],
  type: ['type', 'transaction type', 'cr/dr', 'txn type'],
  balance: ['balance', 'running balance', 'closing balance', 'bal']
};

/**
 * Maps input column headers to normalized field keys using fuzzy string matching.
 */
function mapHeadersToFields(headers) {
  const mapping = {};

  headers.forEach((h, index) => {
    const cleanHeader = String(h).toLowerCase().trim();
    for (const [field, aliases] of Object.entries(COLUMN_ALIASES)) {
      if (!mapping[field] && aliases.some(alias => cleanHeader.includes(alias))) {
        mapping[field] = index;
      }
    }
  });

  return mapping;
}

/**
 * Extracts structured financial transaction line items from raw text extracted from PDF.
 * Regex pattern handles common bank line formats:
 * e.g., "2026-01-15 Swiggy Order Payment 34.50 Debit"
 * e.g., "15/01/2026 Salary Deposit 5500.00 Credit"
 * e.g., "15 Jan 2026 Netflix Subscription 19.99"
 */
function extractPdfTransactionLines(pdfText) {
  const lines = pdfText.split(/\r?\n/);
  const transactions = [];

  // Patterns for date matching at start of line
  const dateRegex = /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}\s+[A-Za-z]{3}\s+\d{4})/;
  // Pattern to find monetary amounts in string
  const amountRegex = /(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?)/g;

  lines.forEach((line) => {
    const trimmedLine = line.trim();
    if (!trimmedLine) return;

    const dateMatch = trimmedLine.match(dateRegex);
    if (!dateMatch) return;

    const rawDate = dateMatch[0];
    const restOfLine = trimmedLine.substring(rawDate.length).trim();

    // Extract numbers to identify amount
    const numbers = restOfLine.match(/[\d,]+\.\d{2}|[\d,]+/g);
    if (!numbers || numbers.length === 0) return;

    // Last or second to last number is usually amount/balance
    const amountCandidate = parseFloat(numbers[0].replace(/,/g, ''));
    if (isNaN(amountCandidate) || amountCandidate <= 0) return;

    // Detect credit vs debit indicators
    const isCredit = /credit|cr|deposit|refund|salary|income|\+/i.test(restOfLine);
    const isDebit = /debit|dr|withdrawal|payment|charge|-/i.test(restOfLine) || !isCredit;

    // Extract description by stripping out numbers and keywords
    let description = restOfLine
      .replace(/credit|debit|cr|dr|deposit|withdrawal/gi, '')
      .replace(/[\d,]+\.\d{2}|[\d,]+/g, '')
      .trim();

    if (!description || description.length < 2) {
      description = 'Bank Transaction';
    }

    // High confidence check: requires date + valid positive amount + description
    const isLowConfidence = description === 'Bank Transaction' || isNaN(amountCandidate);

    transactions.push({
      dateStr: rawDate,
      description,
      amount: amountCandidate,
      type: isCredit ? 'credit' : 'debit',
      confidence: isLowConfidence ? 'low' : 'high'
    });
  });

  return transactions;
}

module.exports = {
  mapHeadersToFields,
  extractPdfTransactionLines
};
