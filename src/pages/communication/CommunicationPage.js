import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Grid, Stack, TextField, Typography, Chip, LinearProgress, Divider } from '@mui/material';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { aiAPI, whatsappAPI } from '@/services/api';

const CommunicationPage = () => {
  const [messages, setMessages] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [question, setQuestion] = useState('Draft a GST due date reminder for a client who has not shared purchase data.');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(true);
  const [webStatus, setWebStatus] = useState(null);
  const [waForm, setWaForm] = useState({ client: 'Test Client', phone: '+91', type: 'general', message: 'Hello from TaxFlow local WhatsApp Web test.' });
  const [sendResult, setSendResult] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [m, t, w] = await Promise.all([
        whatsappAPI.getMessages().catch(() => []),
        whatsappAPI.getTemplates().catch(() => []),
        whatsappAPI.getWebStatus().catch(() => null),
      ]);
      setMessages(m || []);
      setTemplates(t || []);
      setWebStatus(w);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const startWhatsAppWeb = async () => {
    setSendResult('Starting WhatsApp Web. Scan QR after it appears.');
    try {
      const status = await whatsappAPI.startWebClient();
      setWebStatus(status);
      setTimeout(load, 3000);
    } catch (e) { setSendResult(e.response?.data?.message || e.message); }
  };

  const logoutWhatsAppWeb = async () => {
    try { setWebStatus(await whatsappAPI.logoutWebClient()); } catch (e) { setSendResult(e.response?.data?.message || e.message); }
  };

  const sendWhatsApp = async () => {
    setSendResult('Sending...');
    try {
      const sent = await whatsappAPI.sendMessage(waForm);
      setSendResult(`Message ${sent.status}. Provider: ${sent.provider}`);
      await load();
    } catch (e) { setSendResult(e.response?.data?.message || e.message); }
  };

  const askAI = async () => {
    setAnswer('Generating...');
    try { setAnswer((await aiAPI.ask(question)).answer); } catch (e) { setAnswer(e.response?.data?.message || e.message); }
  };

  return (
    <Box p={3}>
      <Typography variant="h4" fontWeight={900}>Communication Hub</Typography>
      <Typography color="text.secondary" mb={3}>WhatsApp logs, local QR-based WhatsApp Web testing, templates and AI prompt engineering.</Typography>
      {loading && <LinearProgress sx={{ mb: 2 }} />}
      <Grid container spacing={2}>
        <Grid item xs={12} md={7}>
          <Stack spacing={2}>
            <Card sx={{ borderRadius: 3 }}><CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}><QrCode2Icon color="success" /><Typography variant="h6" fontWeight={800}>Free Local WhatsApp Web Provider</Typography></Stack>
              <Alert severity="warning" sx={{ mb: 2 }}>Use this only for local demo/testing. It uses WhatsApp Web QR login and is not the official production WhatsApp Business API.</Alert>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems="center" mb={2}>
                <Chip label={`Event: ${webStatus?.lastEvent || 'unknown'}`} />
                <Chip color={webStatus?.ready ? 'success' : 'default'} label={webStatus?.ready ? 'Ready' : webStatus?.initializing ? 'Starting' : 'Not started'} />
                <Button variant="contained" startIcon={<QrCode2Icon />} onClick={startWhatsAppWeb}>Start / Get QR</Button>
                <Button variant="outlined" color="error" onClick={logoutWhatsAppWeb}>Logout</Button>
                <Button variant="text" onClick={load}>Refresh</Button>
              </Stack>
              {webStatus?.latestQrDataUrl && <Box textAlign="center" mb={2}><img src={webStatus.latestQrDataUrl} alt="WhatsApp QR" style={{ maxWidth: 260, width: '100%' }} /><Typography variant="body2" color="text.secondary">Scan from WhatsApp mobile app → Linked devices → Link a device.</Typography></Box>}
              {webStatus?.lastError && <Alert severity="error" sx={{ mb: 2 }}>{webStatus.lastError}</Alert>}
              <Divider sx={{ my: 2 }} />
              <Typography fontWeight={800} mb={1}>Send Test Message</Typography>
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}><TextField label="Client Name" fullWidth value={waForm.client} onChange={(e) => setWaForm({ ...waForm, client: e.target.value })} /></Grid>
                <Grid item xs={12} sm={6}><TextField label="Phone with country code" fullWidth value={waForm.phone} onChange={(e) => setWaForm({ ...waForm, phone: e.target.value })} helperText="Example: +919876543210" /></Grid>
                <Grid item xs={12}><TextField label="Message" fullWidth multiline minRows={3} value={waForm.message} onChange={(e) => setWaForm({ ...waForm, message: e.target.value })} /></Grid>
                <Grid item xs={12}><Button variant="contained" color="success" startIcon={<WhatsAppIcon />} onClick={sendWhatsApp}>Send WhatsApp</Button></Grid>
              </Grid>
              {sendResult && <Alert severity={sendResult.toLowerCase().includes('failed') || sendResult.toLowerCase().includes('error') ? 'error' : 'info'} sx={{ mt: 2 }}>{sendResult}</Alert>}
            </CardContent></Card>

            <Card sx={{ borderRadius: 3 }}><CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}><WhatsAppIcon color="success" /><Typography variant="h6" fontWeight={800}>Automation Messages</Typography></Stack>
              <Stack spacing={1.25}>{messages.slice(0, 12).map((m) => <Card key={m._id} variant="outlined" sx={{ borderRadius: 2 }}><CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}><Stack direction="row" justifyContent="space-between"><Box><Typography fontWeight={700}>{m.client}</Typography><Typography variant="body2" color="text.secondary">{m.message}</Typography><Typography variant="caption" color="text.secondary">{m.phone} · {m.provider} · {m.status}</Typography></Box><Chip label={m.type} size="small" /></Stack></CardContent></Card>)}</Stack>
              {!messages.length && <Alert severity="info">No messages yet. Start WhatsApp Web and send a test message, or run Tax Automation to generate reminders.</Alert>}
            </CardContent></Card>
          </Stack>
        </Grid>
        <Grid item xs={12} md={5}>
          <Stack spacing={2}>
            <Card sx={{ borderRadius: 3 }}><CardContent>
              <Stack direction="row" spacing={1} alignItems="center" mb={2}><SmartToyIcon color="primary" /><Typography variant="h6" fontWeight={800}>AI Prompt Engineer</Typography></Stack>
              <TextField label="Prompt" value={question} onChange={(e) => setQuestion(e.target.value)} fullWidth multiline minRows={4} />
              <Button variant="contained" sx={{ mt: 2 }} onClick={askAI}>Ask TaxFlow AI</Button>
              {answer && <Alert severity="success" sx={{ mt: 2, whiteSpace: 'pre-wrap' }}>{answer}</Alert>}
            </CardContent></Card>
            <Card sx={{ borderRadius: 3 }}><CardContent>
              <Typography variant="h6" fontWeight={800} mb={1}>Approved Templates</Typography>
              <Stack spacing={1}>{templates.slice(0, 8).map((t) => <Chip key={t._id} label={`${t.name} · ${t.category}`} variant="outlined" />)}</Stack>
              {!templates.length && <Typography color="text.secondary" variant="body2">Create templates from backend or existing WhatsApp page. Automation can use them through rules.</Typography>}
            </CardContent></Card>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};
export default CommunicationPage;
