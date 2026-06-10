import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Box, Button, Card, CardContent, Chip, Divider, Grid, LinearProgress,
  MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import PeopleIcon from '@mui/icons-material/People';
import FolderIcon from '@mui/icons-material/Folder';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PaymentIcon from '@mui/icons-material/Payment';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import { useSelector } from 'react-redux';
import { clientsAPI, serviceTasksAPI, documentsAPI, adminAPI } from '@/services/api';

const founderLimits = {
  label: 'Founder MVP', maxClients: 10, maxStaffUsers: 1, storageMB: 500,
  whatsappMessagesPerMonth: 100, aiAnswersPerMonth: 100, ocrPagesPerMonth: 100,
};

const mustHave = [
  { title: 'Super Admin', icon: AdminPanelSettingsIcon, items: ['Total CA users', 'Subscription status', 'Activate/deactivate accounts', 'Usage count'] },
  { title: 'CA Login + Dashboard', icon: PeopleIcon, items: ['CA dashboard', 'Add/edit/delete client', 'Assign work status', 'Staff-ready roles'] },
  { title: 'Client Management', icon: PeopleIcon, items: ['Name, phone, email', 'PAN, Aadhaar, GSTIN', 'Individual / Business / Company', 'ITR, GST, TDS, Bookkeeping, Audit'] },
  { title: 'Document Upload', icon: FolderIcon, items: ['PAN', 'Aadhaar', 'GST certificate', 'Bank statement', 'Form 16', 'Other documents'] },
  { title: 'Work Tracker', icon: FactCheckIcon, items: ['Pending', 'In Progress', 'Waiting for Document', 'Filed', 'Completed'] },
  { title: 'WhatsApp Reminder', icon: WhatsAppIcon, items: ['Free wa.me link now', 'Meta API-ready later', 'Due date reminders', 'Payment reminders'] },
  { title: 'Payment Link', icon: PaymentIcon, items: ['Razorpay-ready order', 'Pending/Paid/Failed status', 'No fixed gateway cost'] },
  { title: 'AI + OCR', icon: AutoAwesomeIcon, items: ['100 AI answers/month', 'Tax summary', 'Reminder generation', 'Tesseract OCR for KYC docs'] },
];

const serviceOptions = ['ITR', 'GST', 'TDS', 'Bookkeeping', 'Audit'];
const taskStatuses = ['pending', 'processing', 'docs_pending', 'filed', 'completed'];

const UsageBar = ({ label, used, limit }) => {
  const value = limit ? Math.min(100, Math.round((Number(used || 0) / Number(limit)) * 100)) : 0;
  return (
    <Box sx={{ mb: 1.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{label}</Typography>
        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{used || 0}/{limit}</Typography>
      </Box>
      <LinearProgress variant="determinate" value={value} sx={{ height: 7, borderRadius: 4 }} />
    </Box>
  );
};

const SaaSMVPPage = () => {
  const { user } = useSelector((s) => s.auth);
  const [clients, setClients] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [docs, setDocs] = useState([]);
  const [adminStats, setAdminStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', phone: '', panNumber: '', aadhaarNumber: '', gstin: '',
    clientType: 'Individual', services: ['ITR'], workStatus: 'pending',
  });

  const limits = adminStats?.currentUserLimits || founderLimits;
  const usage = adminStats?.currentUserUsage || {
    clients: clients.length,
    storageMB: Math.round((docs.reduce((sum, doc) => sum + Number(doc.sizeBytes || 0), 0) / (1024 * 1024)) * 100) / 100,
    whatsappMessages: 0,
    aiAnswers: 0,
    ocrPages: docs.length,
  };

  const load = async () => {
    setLoading(true);
    try {
      const [clientList, taskList, docList] = await Promise.all([
        clientsAPI.getAll(), serviceTasksAPI.getAll(), documentsAPI.getAll(),
      ]);
      setClients(clientList || []);
      setTasks(taskList || []);
      setDocs(docList || []);
      if (['Admin', 'Manager'].includes(user?.role)) {
        const stats = await adminAPI.getStats().catch(() => null);
        setAdminStats(stats);
      }
    } catch (err) {
      setMessage(err.response?.data?.message || 'Could not load SaaS dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const taskSummary = useMemo(() => ({
    pending: tasks.filter((t) => ['pending', 'docs_pending'].includes(t.status)).length,
    progress: tasks.filter((t) => ['processing', 'review'].includes(t.status)).length,
    filed: tasks.filter((t) => t.status === 'filed').length,
    completed: tasks.filter((t) => t.status === 'completed').length,
  }), [tasks]);

  const createStarterClient = async () => {
    setMessage('');
    if (!form.name || !form.email) {
      setMessage('Client name and email are required.');
      return;
    }
    try {
      const client = await clientsAPI.create({
        name: form.name,
        email: form.email,
        phone: form.phone,
        panNumber: form.panNumber,
        aadhaarNumber: form.aadhaarNumber,
        gstNumber: form.gstin,
        gstin: form.gstin,
        businessType: form.clientType,
        clientType: form.clientType,
        services: form.services,
        status: 'active',
        autoCreateServiceTasks: true,
        serviceTaskDefaults: {
          bookkeeping: { status: form.workStatus },
          audit: { status: form.workStatus },
          consultation: { status: form.workStatus },
          tds: { status: form.workStatus },
        },
      });
      await serviceTasksAPI.create({
        clientId: client._id,
        client: client.name,
        serviceType: form.services.includes('Bookkeeping') ? 'Bookkeeping' : form.services.includes('Audit') ? 'Audit' : 'Consultation',
        taskType: `${form.services.join(', ')} onboarding`,
        status: form.workStatus,
        priority: 'medium',
        documentsRequired: ['PAN', 'Aadhaar', 'GST Certificate', 'Bank Statement', 'Form 16'],
        notes: 'Created from 10-client SaaS MVP quick onboarding.',
      }).catch(() => null);
      setMessage('Client created with SaaS MVP limits and starter work task.');
      setForm((prev) => ({ ...prev, name: '', email: '', phone: '', panNumber: '', aadhaarNumber: '', gstin: '' }));
      load();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Client create failed.');
    }
  };

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <Box sx={{ width: 46, height: 46, borderRadius: 3, display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#6366F1,#06B6D4)' }}>
          <RocketLaunchIcon sx={{ color: '#fff' }} />
        </Box>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 900 }}>TaxFlow CA SaaS MVP</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Minimum-cost launch setup for your first 10 clients</Typography>
        </Box>
        <Chip label={`${limits.label || 'Founder MVP'} • 10-client start`} color="primary" sx={{ ml: 'auto', fontWeight: 800 }} />
      </Box>

      {message && <Alert severity={message.includes('failed') || message.includes('required') || message.includes('limit') ? 'warning' : 'success'} sx={{ mb: 2 }}>{message}</Alert>}

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card><CardContent>
            <Typography sx={{ fontWeight: 800, mb: 2 }}>Founder MVP Usage Guard</Typography>
            <UsageBar label="Clients" used={usage.clients || clients.length} limit={limits.maxClients || 10} />
            <UsageBar label="Storage MB" used={usage.storageMB || 0} limit={limits.storageMB || 500} />
            <UsageBar label="WhatsApp / month" used={usage.whatsappMessages || 0} limit={limits.whatsappMessagesPerMonth || 100} />
            <UsageBar label="AI answers / month" used={usage.aiAnswers || 0} limit={limits.aiAnswersPerMonth || 100} />
            <UsageBar label="OCR pages / month" used={usage.ocrPages || docs.length} limit={limits.ocrPagesPerMonth || 100} />
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card><CardContent>
            <Typography sx={{ fontWeight: 800, mb: 2 }}>Work Tracker</Typography>
            <Grid container spacing={1}>
              <Grid item xs={6}><Chip label={`Pending ${taskSummary.pending}`} sx={{ width: '100%', fontWeight: 700 }} /></Grid>
              <Grid item xs={6}><Chip label={`In Progress ${taskSummary.progress}`} sx={{ width: '100%', fontWeight: 700 }} /></Grid>
              <Grid item xs={6}><Chip label={`Filed ${taskSummary.filed}`} sx={{ width: '100%', fontWeight: 700 }} /></Grid>
              <Grid item xs={6}><Chip label={`Completed ${taskSummary.completed}`} sx={{ width: '100%', fontWeight: 700 }} /></Grid>
            </Grid>
            <Divider sx={{ my: 2 }} />
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>This is connected to MongoDB service tasks. Use it to show CA clients live work status.</Typography>
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card><CardContent>
            <Typography sx={{ fontWeight: 800, mb: 2 }}>Minimum Cost Mode</Typography>
            <Stack spacing={1}>
              <Chip label="Vercel Free frontend" variant="outlined" />
              <Chip label="MongoDB Atlas M0/M2" variant="outlined" />
              <Chip label="WhatsApp wa.me now, Meta API later" variant="outlined" />
              <Chip label="Razorpay no fixed fee" variant="outlined" />
              <Chip label="Tesseract OCR free" variant="outlined" />
            </Stack>
          </CardContent></Card>
        </Grid>
      </Grid>

      <Grid container spacing={2.5}>
        <Grid item xs={12} lg={5}>
          <Card><CardContent>
            <Typography sx={{ fontWeight: 900, mb: 2 }}>Quick Add First 10 Clients</Typography>
            <Grid container spacing={1.5}>
              <Grid item xs={12}><TextField fullWidth size="small" label="Client Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Grid>
              <Grid item xs={12} sm={6}><TextField fullWidth size="small" label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth size="small" label="PAN" value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value })} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth size="small" label="Aadhaar" value={form.aadhaarNumber} onChange={(e) => setForm({ ...form, aadhaarNumber: e.target.value })} /></Grid>
              <Grid item xs={12} sm={4}><TextField fullWidth size="small" label="GSTIN" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth size="small" label="Client Type" value={form.clientType} onChange={(e) => setForm({ ...form, clientType: e.target.value })}>
                  {['Individual', 'Business', 'Company'].map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth size="small" label="Work Status" value={form.workStatus} onChange={(e) => setForm({ ...form, workStatus: e.target.value })}>
                  {taskStatuses.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Services" value={form.services} onChange={(e) => setForm({ ...form, services: e.target.value })}>
                  {serviceOptions.map((v) => <MenuItem key={v} value={v}>{v}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={12}><Button fullWidth variant="contained" disabled={loading || (usage.clients || clients.length) >= (limits.maxClients || 10)} onClick={createStarterClient}>Create Client + Work Tracker</Button></Grid>
            </Grid>
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} lg={7}>
          <Grid container spacing={2}>
            {mustHave.map((feature) => {
              const Icon = feature.icon;
              return (
                <Grid item xs={12} sm={6} key={feature.title}>
                  <Card sx={{ height: '100%' }}><CardContent>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mb: 1 }}>
                      <Icon color="primary" />
                      <Typography sx={{ fontWeight: 900 }}>{feature.title}</Typography>
                    </Box>
                    <Stack spacing={0.75}>{feature.items.map((item) => <Typography key={item} sx={{ fontSize: 13, color: 'text.secondary' }}>✓ {item}</Typography>)}</Stack>
                  </CardContent></Card>
                </Grid>
              );
            })}
          </Grid>
        </Grid>
      </Grid>
    </Box>
  );
};

export default SaaSMVPPage;
