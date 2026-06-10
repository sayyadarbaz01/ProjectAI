const pad = (n) => String(n).padStart(2, '0');

const monthName = (date) => date.toLocaleString('en-IN', { month: 'short', year: 'numeric' });

const getGSTDueDate = (returnType, periodDate = new Date()) => {
  const year = periodDate.getFullYear();
  const month = periodDate.getMonth();
  const nextMonth = new Date(year, month + 1, 1);
  if (returnType === 'GSTR-1') return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 11);
  if (returnType === 'GSTR-3B') return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 20);
  if (returnType === 'GSTR-9') return new Date(year + 1, 11, 31);
  return new Date(nextMonth.getFullYear(), nextMonth.getMonth(), 20);
};

const getITRDueDate = (businessType = 'Individual') => {
  const now = new Date();
  const fyEndYear = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  const requiresAudit = ['Pvt Ltd', 'LLP', 'Partnership'].includes(businessType);
  return requiresAudit ? new Date(fyEndYear, 9, 31) : new Date(fyEndYear, 6, 31);
};

const getCurrentAssessmentYear = () => {
  const now = new Date();
  const start = now.getMonth() >= 3 ? now.getFullYear() + 1 : now.getFullYear();
  return `AY ${start}-${String(start + 1).slice(-2)}`;
};

const getCurrentPeriod = () => monthName(new Date());

const toDateInput = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

module.exports = { getGSTDueDate, getITRDueDate, getCurrentAssessmentYear, getCurrentPeriod, toDateInput };
