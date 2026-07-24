const fs = require('fs');
const path = require('path');
const Papa = require('papaparse');
const XLSX = require('xlsx');
const pdfParse = require('pdf-parse');

const { mapHeadersToFields, extractPdfTransactionLines } = require('../utils/parserHelpers');
const { parseAndNormalizeDate } = require('../utils/dateUtils');
const { categorizeBatch } = require('./categorization.service');

/**
 * Statement Parsing Service
 * Parses PDF, CSV, and XLSX files locally with zero external API calls.
 */
async function parseFile(filePath, fileType) {
  const extension = (fileType || path.extname(filePath).replace('.', '')).toLowerCase();
  let rawTransactions = [];

  if (extension === 'csv') {
    rawTransactions = await parseCsv(filePath);
  } else if (extension === 'xlsx' || extension === 'xls') {
    rawTransactions = await parseExcel(filePath);
  } else if (extension === 'pdf') {
    rawTransactions = await parsePdf(filePath);
  } else {
    throw new Error(`Unsupported file extension: ${extension}`);
  }

  // Auto-categorize all parsed transactions locally
  const categorizedTransactions = await categorizeBatch(rawTransactions);
  return categorizedTransactions;
}

/**
 * Parses CSV file using PapaParse.
 */
function parseCsv(filePath) {
  return new Promise((resolve, reject) => {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    Papa.parse(fileContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const headers = results.meta.fields || [];
          const mapping = mapHeadersToFields(headers);
          const parsed = [];

          results.data.forEach((row) => {
            const rawDate = mapping.date !== undefined ? row[headers[mapping.date]] : (row['Date'] || row['date']);
            const desc = mapping.description !== undefined ? row[headers[mapping.description]] : (row['Description'] || row['narration'] || row['particulars'] || 'Transaction');
            const debit = mapping.debit !== undefined ? parseFloat(row[headers[mapping.debit]]) : null;
            const credit = mapping.credit !== undefined ? parseFloat(row[headers[mapping.credit]]) : null;
            const amountVal = mapping.amount !== undefined ? parseFloat(row[headers[mapping.amount]]) : null;
            const typeVal = mapping.type !== undefined ? String(row[headers[mapping.type]]).toLowerCase() : null;

            let finalAmount = 0;
            let finalType = 'debit';

            if (!isNaN(debit) && debit > 0) {
              finalAmount = debit;
              finalType = 'debit';
            } else if (!isNaN(credit) && credit > 0) {
              finalAmount = credit;
              finalType = 'credit';
            } else if (!isNaN(amountVal) && amountVal !== 0) {
              finalAmount = Math.abs(amountVal);
              finalType = typeVal && (typeVal.includes('cr') || typeVal.includes('credit') || amountVal > 0) ? 'credit' : 'debit';
            }

            if (finalAmount > 0) {
              parsed.push({
                date: parseAndNormalizeDate(rawDate),
                description: String(desc || 'Bank Transaction').trim(),
                amount: Number(finalAmount.toFixed(2)),
                type: finalType,
                is_flagged: false,
                flag_reason: null
              });
            }
          });

          resolve(parsed);
        } catch (err) {
          reject(err);
        }
      },
      error: (err) => reject(err)
    });
  });
}

/**
 * Parses XLSX/XLS file using SheetJS (xlsx).
 */
async function parseExcel(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  if (!rows || rows.length === 0) return [];

  const headers = rows[0].map(h => String(h || ''));
  const mapping = mapHeadersToFields(headers);

  const parsed = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const rawDate = mapping.date !== undefined ? row[mapping.date] : row[0];
    const desc = mapping.description !== undefined ? row[mapping.description] : row[1];
    const debit = mapping.debit !== undefined ? parseFloat(row[mapping.debit]) : null;
    const credit = mapping.credit !== undefined ? parseFloat(row[mapping.credit]) : null;
    const amountVal = mapping.amount !== undefined ? parseFloat(row[mapping.amount]) : null;

    let finalAmount = 0;
    let finalType = 'debit';

    if (!isNaN(debit) && debit > 0) {
      finalAmount = debit;
      finalType = 'debit';
    } else if (!isNaN(credit) && credit > 0) {
      finalAmount = credit;
      finalType = 'credit';
    } else if (!isNaN(amountVal) && amountVal !== 0) {
      finalAmount = Math.abs(amountVal);
      finalType = amountVal > 0 ? 'credit' : 'debit';
    }

    if (finalAmount > 0) {
      parsed.push({
        date: parseAndNormalizeDate(rawDate),
        description: String(desc || 'Excel Transaction').trim(),
        amount: Number(finalAmount.toFixed(2)),
        type: finalType,
        is_flagged: false,
        flag_reason: null
      });
    }
  }

  return parsed;
}

/**
 * Parses PDF file using pdf-parse and regex line extractor.
 */
async function parsePdf(filePath) {
  const dataBuffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(dataBuffer);
  const extractedLines = extractPdfTransactionLines(pdfData.text);

  return extractedLines.map((item) => {
    const isLowConfidence = item.confidence === 'low';
    return {
      date: parseAndNormalizeDate(item.dateStr),
      description: item.description,
      amount: Number(item.amount.toFixed(2)),
      type: item.type,
      is_flagged: isLowConfidence,
      flag_reason: isLowConfidence ? 'Low parsing confidence for PDF transaction line' : null
    };
  });
}

module.exports = {
  parseFile
};
