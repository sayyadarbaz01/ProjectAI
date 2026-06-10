const TaxComputation = require('../models/TaxComputation');
const { asyncHandler } = require('../middleware/errorMiddleware');
const { calculateGST, calculateITRIndividual, saveComputation } = require('../services/taxCalculationService');
const { writeAuditLog } = require('../services/auditService');

exports.calculate = asyncHandler(async (req, res) => {
  const { type, inputs } = req.body;
  const output = type === 'GST' ? calculateGST(inputs) : calculateITRIndividual(inputs);
  res.json({ success: true, data: output });
});

exports.save = asyncHandler(async (req, res) => {
  const computation = await saveComputation(req.body);
  await writeAuditLog({ req, action: 'TAX_COMPUTATION_SAVED', resource: 'TaxComputation', resourceId: computation._id, after: computation });
  res.status(201).json({ success: true, data: computation });
});

exports.list = asyncHandler(async (req, res) => {
  const { type, clientId, status } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (clientId) filter.clientId = clientId;
  if (status) filter.status = status;
  const data = await TaxComputation.find(filter).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data });
});
