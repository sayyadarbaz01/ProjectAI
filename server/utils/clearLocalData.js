/**
 * Clear local TaxFlow data safely during development.
 * Usage from server folder:
 *   npm run db:clear
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');

const models = [
  require('../models/Client'),
  require('../models/Lead'),
  require('../models/ITRFiling'),
  require('../models/GSTFiling'),
  require('../models/Document'),
  require('../models/Invoice'),
  require('../models/Reminder'),
  require('../models/ServiceTask'),
  require('../models/ComplianceCalendar'),
  require('../models/AutomationRule'),
  require('../models/AutomationLog'),
  require('../models/AuditLog'),
  require('../models/KnowledgeChunk'),
  require('../models/PaymentTransaction'),
  require('../models/TaxComputation'),
];
const { WhatsAppMessage, WATemplate } = require('../models/WhatsApp');
models.push(WhatsAppMessage, WATemplate);

async function run() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/taxflow_ai';
  if (!uri.includes('127.0.0.1') && !uri.includes('localhost')) {
    console.error('Refusing to clear non-local MongoDB:', uri);
    process.exit(1);
  }
  await mongoose.connect(uri);
  for (const model of models) {
    await model.deleteMany({});
    console.log(`Cleared ${model.collection.name}`);
  }
  await mongoose.disconnect();
  console.log('Local TaxFlow data cleared. Users are preserved only if you did not include User model.');
}

run().catch(async (err) => {
  console.error(err);
  try { await mongoose.disconnect(); } catch (_) {}
  process.exit(1);
});
