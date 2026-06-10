import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider, Grid, LinearProgress, Stack, Switch, Tab, Tabs, Typography } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import { automationAPI } from '@/services/api';

const statusColor = (status) => ({ filed: 'success', overdue: 'error', docs_pending: 'warning', processing: 'info', pending: 'default', review: 'secondary' }[status] || 'default');

const Stat = ({ label, value, hint }) => (
  <Card sx={{ borderRadius: 3, height: '100%' }}>
    <CardContent>
      <Typography color="text.secondary" variant="body2">{label}</Typography>
      <Typography variant="h4" fontWeight={800}>{value}</Typography>
      {hint && <Typography color="text.secondary" variant="caption">{hint}</Typography>}
    </CardContent>
  </Card>
);

const TaxAutomationPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState(0);
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try { setData(await automationAPI.overview()); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    const map = Object.fromEntries((data?.stats || []).map((s) => [s._id, s.count]));
    const calendar = data?.calendar || [];
    return {
      total: calendar.length,
      pending: map.pending || 0,
      overdue: map.overdue || 0,
      docs: map.docs_pending || 0,
    };
  }, [data]);

  const runNow = async () => {
    setRunning(true); setMessage('');
    try {
      const result = await automationAPI.runNow();
      setMessage(`Automation completed. GST ${result.compliance?.gst || 0}, ITR ${result.compliance?.itr || 0}, reminders ${result.due?.sent || 0}.`);
      await load();
    } catch (e) { setMessage(e.response?.data?.message || e.message); }
    finally { setRunning(false); }
  };

  const generateCompliance = async () => {
    setRunning(true); setMessage('');
    try {
      const result = await automationAPI.generateCompliance();
      setMessage(`Compliance calendar generated: GST ${result.gst}, ITR ${result.itr}.`);
      await load();
    } catch (e) { setMessage(e.response?.data?.message || e.message); }
    finally { setRunning(false); }
  };

  if (loading) return <Box p={3}><LinearProgress /></Box>;

  return (
    <Box p={3}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={900}>Tax Automation Engine</Typography>
          <Typography color="text.secondary">GST, ITR, TDS, documents, reminders, payments and AI workflows in one place.</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<EventAvailableIcon />} onClick={generateCompliance} disabled={running}>Generate Calendar</Button>
          <Button variant="contained" startIcon={running ? <CircularProgress size={18} /> : <PlayArrowIcon />} onClick={runNow} disabled={running}>Run Automation</Button>
        </Stack>
      </Stack>
      {message && <Alert severity={message.includes('completed') || message.includes('generated') ? 'success' : 'info'} sx={{ mb: 2 }}>{message}</Alert>}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={12} md={3}><Stat label="Compliance Items" value={stats.total} hint="Auto generated calendar" /></Grid>
        <Grid item xs={12} md={3}><Stat label="Pending" value={stats.pending} hint="Open tax work" /></Grid>
        <Grid item xs={12} md={3}><Stat label="Docs Pending" value={stats.docs} hint="ITR/GST documents missing" /></Grid>
        <Grid item xs={12} md={3}><Stat label="Overdue" value={stats.overdue} hint="Auto marked after due date" /></Grid>
      </Grid>

      <Card sx={{ borderRadius: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Compliance Calendar" />
          <Tab label="Automation Rules" />
          <Tab label="Execution Logs" />
          <Tab label="AI Automation Notes" icon={<SmartToyIcon />} iconPosition="start" />
        </Tabs>
        <CardContent>
          {tab === 0 && <Stack spacing={1.25}>{(data?.calendar || []).map((item) => <Card key={item._id} variant="outlined" sx={{ borderRadius: 2 }}><CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}><Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1}><Box><Typography fontWeight={800}>{item.client} · {item.returnType}</Typography><Typography color="text.secondary" variant="body2">{item.type} · {item.period} · Due {new Date(item.dueDate).toLocaleDateString('en-IN')}</Typography></Box><Chip label={item.status} color={statusColor(item.status)} size="small" /></Stack></CardContent></Card>)}</Stack>}
          {tab === 1 && <Stack spacing={1.25}>{(data?.rules || []).map((rule) => <Card key={rule._id} variant="outlined" sx={{ borderRadius: 2 }}><CardContent><Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1}><Box><Typography fontWeight={800}>{rule.name}</Typography><Typography color="text.secondary" variant="body2">When {rule.triggerType} → {rule.actionType} via {rule.channel}</Typography><Typography variant="caption">Applies to: {(rule.appliesTo || []).join(', ') || 'All'}</Typography></Box><Switch checked={rule.enabled} onChange={(e) => automationAPI.updateRule(rule._id, { enabled: e.target.checked }).then(load)} /></Stack></CardContent></Card>)}</Stack>}
          {tab === 2 && <Stack spacing={1.25}>{(data?.logs || []).map((log) => <Box key={log._id}><Stack direction="row" justifyContent="space-between" spacing={2}><Box><Typography fontWeight={700}>{log.action}</Typography><Typography color="text.secondary" variant="body2">{log.message}</Typography></Box><Chip label={log.status} color={log.status === 'success' ? 'success' : 'error'} size="small" /></Stack><Divider sx={{ mt: 1.25 }} /></Box>)}</Stack>}
          {tab === 3 && <Alert severity="info">AI layer is connected through /api/ai. Add OPENAI_API_KEY and OPENAI_EMBEDDING_MODEL in server/.env. Knowledge chunks are embedded, searched, and injected into prompts for tax assistant answers.</Alert>}
        </CardContent>
      </Card>
    </Box>
  );
};

export default TaxAutomationPage;
