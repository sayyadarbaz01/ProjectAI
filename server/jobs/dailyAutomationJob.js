const cron = require('node-cron');
const { runDailyAutomation, ensureDefaultRules } = require('../services/automationService');

const startAutomationJobs = async () => {
  await ensureDefaultRules();
  if (process.env.ENABLE_CRON === 'false') {
    console.log('⏸️  Automation cron disabled by ENABLE_CRON=false');
    return;
  }
  cron.schedule(process.env.DAILY_AUTOMATION_CRON || '0 9 * * *', async () => {
    try {
      console.log('🤖 Running daily TaxFlow automation...');
      const result = await runDailyAutomation();
      console.log('✅ Automation completed:', JSON.stringify(result));
    } catch (error) {
      console.error('❌ Automation job failed:', error.message);
    }
  }, { timezone: process.env.TZ || 'Asia/Kolkata' });
  console.log('✅ TaxFlow automation scheduler started');
};

module.exports = { startAutomationJobs };
