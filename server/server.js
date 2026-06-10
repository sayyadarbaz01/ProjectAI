const path = require('path');

// Load .env from server/ directory explicitly
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./app');
const connectDB = require('./config/db');
const { startAutomationJobs } = require('./jobs/dailyAutomationJob');

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();
  await startAutomationJobs();
  app.listen(PORT, () => {
    console.log(`🚀 TaxFlow API running on http://localhost:${PORT}  [${process.env.NODE_ENV || 'development'}]`);
  });
};

start();
