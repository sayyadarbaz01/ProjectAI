import axios from 'axios';

// ─── Axios instance ────────────────────────────────────────────────────────────
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT to every request automatically.
// The canonical key is taxflow_token. token/authToken/accessToken are kept
// as aliases so browser checks and older code still work.
export const getStoredToken = () => (
  localStorage.getItem('taxflow_token') ||
  localStorage.getItem('token') ||
  localStorage.getItem('authToken') ||
  localStorage.getItem('accessToken')
);

export const persistAuth = ({ token, user } = {}) => {
  if (token) {
    localStorage.setItem('taxflow_token', token);
    localStorage.setItem('token', token);
    localStorage.setItem('authToken', token);
    localStorage.setItem('accessToken', token);
  }
  if (user) {
    const serialized = JSON.stringify(user);
    localStorage.setItem('taxflow_user', serialized);
    localStorage.setItem('user', serialized);
  }
};

export const clearAuthStorage = () => {
  ['taxflow_token', 'token', 'authToken', 'accessToken', 'taxflow_user', 'user'].forEach((key) => localStorage.removeItem(key));
};

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, (error) => Promise.reject(error));

// Global response error handler
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // Token expired or invalid → force logout
    if (error.response?.status === 401) {
      const msg = error.response?.data?.message || '';
      // Only redirect for token issues, not wrong-password on login
      if (msg.includes('expired') || msg.includes('Invalid token') || msg.includes('no longer exists')) {
        clearAuthStorage();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ─── Request deduplication (prevents double-fetch in React StrictMode) ─────────
const inFlight = new Map();
const dedupe = (key, fn) => {
  if (inFlight.has(key)) return inFlight.get(key);
  const p = fn().finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
};


const isFileLike = (value) => (
  typeof File !== 'undefined' && value instanceof File
) || (
  typeof Blob !== 'undefined' && value instanceof Blob
);

const hasUploadPayload = (body = {}) => Boolean(
  body?.photoFile || body?.aadhaarCardFile || body?.panCardFile ||
  (Array.isArray(body?.otherDocumentFiles) && body.otherDocumentFiles.some(Boolean)) ||
  (Array.isArray(body?.documentFiles) && body.documentFiles.some(Boolean))
);

const toClientFormData = (body = {}) => {
  const fd = new FormData();
  const skip = new Set(['photoFile', 'aadhaarCardFile', 'panCardFile', 'otherDocumentFiles', 'documentFiles']);

  Object.entries(body || {}).forEach(([key, value]) => {
    if (skip.has(key) || value === undefined || value === null) return;
    if (Array.isArray(value) || (typeof value === 'object' && !isFileLike(value))) {
      fd.append(key, JSON.stringify(value));
    } else {
      fd.append(key, value);
    }
  });

  if (body.photoFile) fd.append('photo', body.photoFile);
  if (body.aadhaarCardFile) fd.append('aadhaarCard', body.aadhaarCardFile);
  if (body.panCardFile) fd.append('panCard', body.panCardFile);
  (body.otherDocumentFiles || body.documentFiles || []).filter(Boolean).forEach((file) => fd.append('otherDocuments', file));
  return fd;
};

const normalizeClientBody = (body = {}) => hasUploadPayload(body) ? toClientFormData(body) : body;
const clientUploadConfig = (body = {}) => hasUploadPayload(body) ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;

export const fileURL = (url) => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const origin = apiBase.replace(/\/api\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
};

// ─── Auth API ──────────────────────────────────────────────────────────────────
export const login = async (credentials) => {
  const { data } = await apiClient.post('/auth/login', {
    email:    credentials.email.trim().toLowerCase(),
    password: credentials.password,
  });
  persistAuth({ token: data.data?.token, user: data.data?.user });
  return data.data;
};

export const signup = async (payload) => {
  const { data } = await apiClient.post('/auth/signup', {
    name:     payload.name?.trim(),
    email:    payload.email?.trim().toLowerCase(),
    password: payload.password,
    phone:    payload.phone?.trim()   || '',
    company:  payload.company?.trim() || '',
    role:     payload.role            || 'Accountant',
  });
  // Do NOT store token after signup — redirect to login instead
  return data.data;
};

export const getMe = async () => {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
};

// ─── Clients ───────────────────────────────────────────────────────────────────
export const clientsAPI = {
  getAll:  (p)     => dedupe('clients',  () => apiClient.get('/clients',  { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/clients/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/clients', normalizeClientBody(body), clientUploadConfig(body)).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/clients/${id}`, normalizeClientBody(b), clientUploadConfig(b)).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/clients/${id}`).then(r => r.data),
};

// ─── Leads ─────────────────────────────────────────────────────────────────────
export const leadsAPI = {
  getAll:  (p)     => dedupe('leads',    () => apiClient.get('/leads',    { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/leads/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/leads', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/leads/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/leads/${id}`).then(r => r.data),
};

// ─── ITR ───────────────────────────────────────────────────────────────────────
export const itrAPI = {
  getAll:  (p)     => dedupe('itr',      () => apiClient.get('/itr',      { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/itr/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/itr', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/itr/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/itr/${id}`).then(r => r.data),
};

// ─── GST ───────────────────────────────────────────────────────────────────────
export const gstAPI = {
  getAll:  (p)     => dedupe('gst',      () => apiClient.get('/gst',      { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/gst/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/gst', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/gst/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/gst/${id}`).then(r => r.data),
};

// ─── Documents ─────────────────────────────────────────────────────────────────
export const documentsAPI = {
  getAll:  (p)     => dedupe(`documents:${JSON.stringify(p || {})}`, () => apiClient.get('/documents', { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/documents/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/documents', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/documents/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/documents/${id}`).then(r => r.data),
  uploadDocument: (formData) => apiClient.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data.data),
};

// ─── Invoices ──────────────────────────────────────────────────────────────────
export const invoicesAPI = {
  getAll:  (p)     => dedupe('invoices', () => apiClient.get('/invoices', { params: p })).then(r => r.data.data),
  getOne:  (id)    => apiClient.get(`/invoices/${id}`).then(r => r.data.data),
  create:  (body)  => apiClient.post('/invoices', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/invoices/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/invoices/${id}`).then(r => r.data),
};

// ─── Reminders ─────────────────────────────────────────────────────────────────
export const remindersAPI = {
  getAll:  (p)     => dedupe('reminders',() => apiClient.get('/reminders',{ params: p })).then(r => r.data.data),
  create:  (body)  => apiClient.post('/reminders', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/reminders/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/reminders/${id}`).then(r => r.data),
};

// ─── WhatsApp ──────────────────────────────────────────────────────────────────
export const whatsappAPI = {
  getMessages:    (p)     => dedupe('wa-msgs',  () => apiClient.get('/whatsapp/messages',  { params: p })).then(r => r.data.data),
  sendMessage:    (body)  => apiClient.post('/whatsapp/messages', body).then(r => r.data.data),
  getTemplates:   ()      => dedupe('wa-tmpls', () => apiClient.get('/whatsapp/templates')).then(r => r.data.data),
  createTemplate: (body)  => apiClient.post('/whatsapp/templates', body).then(r => r.data.data),
  updateTemplate: (id, b) => apiClient.put(`/whatsapp/templates/${id}`, b).then(r => r.data.data),
  deleteTemplate: (id)    => apiClient.delete(`/whatsapp/templates/${id}`).then(r => r.data),
  getWebStatus:   ()      => apiClient.get('/whatsapp/web/status').then(r => r.data.data),
  startWebClient: ()      => apiClient.post('/whatsapp/web/start').then(r => r.data.data),
  logoutWebClient:()      => apiClient.post('/whatsapp/web/logout').then(r => r.data.data),
};


// ─── Service Tasks ─────────────────────────────────────────────────────────────
export const serviceTasksAPI = {
  getAll:  (p)     => dedupe('service-tasks', () => apiClient.get('/service-tasks', { params: p })).then(r => r.data.data),
  create:  (body)  => apiClient.post('/service-tasks', body).then(r => r.data.data),
  update:  (id, b) => apiClient.put(`/service-tasks/${id}`, b).then(r => r.data.data),
  remove:  (id)    => apiClient.delete(`/service-tasks/${id}`).then(r => r.data),
};

// ─── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats: () => dedupe('dashboard', () => apiClient.get('/dashboard/stats')).then(r => r.data.data),
  search: (q) => apiClient.get('/dashboard/search', { params: { q } }).then(r => r.data.data),
};

// ─── Admin ─────────────────────────────────────────────────────────────────────
export const adminAPI = {
  getStats:   ()      => dedupe('admin-stats', () => apiClient.get('/admin/stats')).then(r => r.data.data),
  getUsers:   ()      => dedupe('admin-users', () => apiClient.get('/admin/users')).then(r => r.data.data),
  updateUser: (id, b) => apiClient.put(`/admin/users/${id}`, b).then(r => r.data.data),
  deleteUser: (id)    => apiClient.delete(`/admin/users/${id}`).then(r => r.data),
};

export { apiClient as axiosInstance };
export default apiClient;

// ─── Tax Automation Engine ────────────────────────────────────────────────────
export const automationAPI = {
  overview: () => apiClient.get('/automation/overview').then(r => r.data.data),
  runNow: () => apiClient.post('/automation/run-now').then(r => r.data.data),
  generateCompliance: () => apiClient.post('/automation/generate-compliance').then(r => r.data.data),
  createRule: (body) => apiClient.post('/automation/rules', body).then(r => r.data.data),
  updateRule: (id, body) => apiClient.put(`/automation/rules/${id}`, body).then(r => r.data.data),
  deleteRule: (id) => apiClient.delete(`/automation/rules/${id}`).then(r => r.data),
};

export const aiAPI = {
  getConfig: () => apiClient.get('/ai/config').then(r => r.data.data),
  ask: (question, options = {}) => apiClient.post('/ai/ask', { question, ...options }).then(r => r.data.data),
  ingestKnowledge: (body) => apiClient.post('/ai/knowledge', body).then(r => r.data.data),
  searchKnowledge: (q, params = {}) => apiClient.get('/ai/knowledge/search', { params: { q, ...params } }).then(r => r.data.data),
  summarizeDocument: (body) => apiClient.post('/ai/summarize-document', body).then(r => r.data.data),
  generateReminder: (body) => apiClient.post('/ai/generate-reminder', body).then(r => r.data.data),
};

export const reportsAPI = {
  getAll: () => apiClient.get('/reports').then(r => r.data.data),
};


export const paymentGatewayAPI = {
  createOrder: (invoiceId) => apiClient.post(`/payments/orders/${invoiceId}`).then(r => r.data.data),
  verify: (body) => apiClient.post('/payments/verify', body).then(r => r.data.data),
  transactions: (p) => apiClient.get('/payments/transactions', { params: p }).then(r => r.data.data),
};

export const taxComputationAPI = {
  list: (p) => apiClient.get('/tax-computations', { params: p }).then(r => r.data.data),
  calculate: (body) => apiClient.post('/tax-computations/calculate', body).then(r => r.data.data),
  save: (body) => apiClient.post('/tax-computations', body).then(r => r.data.data),
};

export const auditAPI = {
  list: (p) => apiClient.get('/audit', { params: p }).then(r => r.data.data),
};
