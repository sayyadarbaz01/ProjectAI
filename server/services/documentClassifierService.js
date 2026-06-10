const patterns = [
  { type: 'Form16', score: 95, keywords: ['form 16', 'part a', 'tds certificate', 'salary'] },
  { type: 'BankStatement', score: 90, keywords: ['bank statement', 'account statement', 'closing balance', 'debit', 'credit'] },
  { type: 'GSTData', score: 90, keywords: ['gstr', 'gstin', 'taxable value', 'cgst', 'sgst', 'igst'] },
  { type: 'Invoice', score: 85, keywords: ['invoice', 'bill to', 'invoice number', 'tax invoice'] },
  { type: 'CapitalGains', score: 85, keywords: ['capital gain', 'contract note', 'demat', 'broker'] },
  { type: 'PnL', score: 80, keywords: ['profit and loss', 'p&l', 'income statement'] },
  { type: 'BalanceSheet', score: 80, keywords: ['balance sheet', 'assets', 'liabilities'] },
  { type: 'KYC', score: 75, keywords: ['aadhaar', 'pan card', 'passport', 'identity'] },
];

const classifyDocument = ({ filename = '', text = '', mimetype = '' }) => {
  const haystack = `${filename} ${text} ${mimetype}`.toLowerCase();
  const ranked = patterns
    .map((p) => ({ ...p, hits: p.keywords.filter((k) => haystack.includes(k)).length }))
    .filter((p) => p.hits > 0)
    .map((p) => ({ type: p.type, confidence: Math.min(99, p.score + p.hits), reason: `Matched ${p.hits} keyword(s).` }))
    .sort((a, b) => b.confidence - a.confidence);
  return ranked[0] || { type: 'Other', confidence: 40, reason: 'No strong tax-document pattern matched.' };
};

module.exports = { classifyDocument };
