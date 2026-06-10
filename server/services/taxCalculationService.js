const TaxComputation = require('../models/TaxComputation');

const round = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

const calculateGST = ({ outwardTaxable = 0, inwardITC = 0, cgst = 0, sgst = 0, igst = 0, cess = 0 } = {}) => {
  const outputTax = round(Number(cgst) + Number(sgst) + Number(igst) + Number(cess));
  const netPayable = Math.max(0, round(outputTax - Number(inwardITC || 0)));
  return { outwardTaxable: round(outwardTaxable), outputTax, inwardITC: round(inwardITC), netPayable };
};

const calculateITRIndividual = ({ salary = 0, businessIncome = 0, capitalGains = 0, otherIncome = 0, deductions = 0, regime = 'new' } = {}) => {
  const grossIncome = round(Number(salary) + Number(businessIncome) + Number(capitalGains) + Number(otherIncome));
  const taxableIncome = Math.max(0, round(grossIncome - Number(deductions || 0)));
  // MVP slab estimator. CA review is mandatory before filing.
  const slabs = regime === 'old'
    ? [[250000, 0], [500000, 0.05], [1000000, 0.2], [Infinity, 0.3]]
    : [[300000, 0], [700000, 0.05], [1000000, 0.1], [1200000, 0.15], [1500000, 0.2], [Infinity, 0.3]];
  let prev = 0; let tax = 0;
  for (const [limit, rate] of slabs) {
    const slabAmount = Math.max(0, Math.min(taxableIncome, limit) - prev);
    tax += slabAmount * rate;
    prev = limit;
    if (taxableIncome <= limit) break;
  }
  const cess = tax * 0.04;
  return { grossIncome, taxableIncome, estimatedTax: round(tax), cess: round(cess), totalTax: round(tax + cess), disclaimer: 'Estimator only. Verify with latest Income Tax rules before filing.' };
};

const saveComputation = async ({ clientId, client, type, period, inputs, source = 'manual' }) => {
  const output = type === 'GST' ? calculateGST(inputs) : calculateITRIndividual(inputs);
  return TaxComputation.create({ clientId, client, type, period, inputs, output, source, status: 'review' });
};

module.exports = { calculateGST, calculateITRIndividual, saveComputation };
