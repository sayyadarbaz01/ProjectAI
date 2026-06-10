import React, { useEffect, useMemo, useState } from 'react';
import { Avatar, Box, Button, Card, Chip, CircularProgress, Divider, Grid, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useDispatch } from 'react-redux';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { clientsAPI, whatsappAPI } from '@/services/api';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import SendIcon from '@mui/icons-material/Send';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import LogoutIcon from '@mui/icons-material/Logout';

const initials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CL';
const statusColor = (status) => status === 'sent' || status === 'ready' ? 'success' : status === 'failed' ? 'error' : 'warning';

const WhatsAppPage = () => {
  const dispatch = useDispatch();
  const [tab, setTab] = useState(0);
  const [clients, setClients] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [message, setMessage] = useState('');
  const [webStatus, setWebStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [clientRows, messageRows] = await Promise.all([
        clientsAPI.getAll(),
        whatsappAPI.getMessages().catch(() => []),
      ]);
      setClients(clientRows || []);
      setMessages(messageRows || []);
      setSelectedClient((current) => current || clientRows?.[0] || null);
      whatsappAPI.getWebStatus().then(setWebStatus).catch(() => null);
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error.response?.data?.message || 'WhatsApp data load failed.' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const selectedMessages = useMemo(() => {
    if (!selectedClient) return [];
    const id = String(selectedClient._id || selectedClient.id || '');
    return messages.filter((item) => String(item.clientId || '') === id || item.client === selectedClient.name);
  }, [messages, selectedClient]);

  const sendMessage = async () => {
    if (!selectedClient || !message.trim()) return;
    try {
      const saved = await whatsappAPI.sendMessage({
        clientId: selectedClient._id || selectedClient.id,
        client: selectedClient.name,
        phone: selectedClient.phone,
        type: 'custom',
        message: message.trim(),
      });
      setMessages((prev) => [saved, ...prev]);
      setMessage('');
      dispatch(showSnackbar({ severity: 'success', message: 'WhatsApp message sent/logged.' }));
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error.response?.data?.message || 'Message failed.' }));
    }
  };

  const startWebClient = async () => {
    try {
      const status = await whatsappAPI.startWebClient();
      setWebStatus(status);
      dispatch(showSnackbar({ severity: 'success', message: 'WhatsApp Web client started. Scan QR if shown.' }));
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error.response?.data?.message || 'Could not start WhatsApp Web.' }));
    }
  };

  const logoutWebClient = async () => {
    try {
      const status = await whatsappAPI.logoutWebClient();
      setWebStatus(status);
      dispatch(showSnackbar({ severity: 'success', message: 'WhatsApp Web logged out.' }));
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error.response?.data?.message || 'Could not logout WhatsApp Web.' }));
    }
  };

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 900 }}>WhatsApp Communication</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Live client chat, provider-backed sending, message logs, and local WebJS testing.</Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<QrCode2Icon />} onClick={startWebClient}>Start WebJS</Button>
          <Button variant="outlined" color="error" startIcon={<LogoutIcon />} onClick={logoutWebClient}>Logout</Button>
        </Stack>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}><Card sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Typography sx={{ fontWeight: 800 }}>Provider Status</Typography><Chip sx={{ mt: 1 }} color={statusColor(webStatus?.status)} label={webStatus?.status || 'log-only / not started'} /></Card></Grid>
        <Grid item xs={12} md={4}><Card sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Typography sx={{ fontWeight: 800 }}>Clients</Typography><Typography variant="h5" sx={{ fontWeight: 900 }}>{clients.length}</Typography></Card></Grid>
        <Grid item xs={12} md={4}><Card sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Typography sx={{ fontWeight: 800 }}>Messages</Typography><Typography variant="h5" sx={{ fontWeight: 900 }}>{messages.length}</Typography></Card></Grid>
      </Grid>

      <Card sx={{ border: '1px solid', borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(_, value) => setTab(value)} sx={{ px: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Tab label="Chat" />
          <Tab label="Logs" />
          <Tab label="Automation Templates" />
        </Tabs>

        {loading ? <Box sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box> : tab === 0 && (
          <Grid container sx={{ minHeight: 520 }}>
            <Grid item xs={12} md={4} sx={{ borderRight: { md: '1px solid' }, borderColor: 'divider' }}>
              <Stack spacing={1} sx={{ p: 2 }}>
                {clients.map((client) => (
                  <Card key={client._id || client.id} onClick={() => setSelectedClient(client)} sx={{ p: 1.5, cursor: 'pointer', border: '1px solid', borderColor: selectedClient?._id === client._id ? 'primary.main' : 'divider' }}>
                    <Stack direction="row" spacing={1.25} alignItems="center"><Avatar>{initials(client.name)}</Avatar><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 800 }}>{client.name}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{client.phone || 'No phone'}</Typography></Box></Stack>
                  </Card>
                ))}
                {!clients.length && <Typography sx={{ color: 'text.secondary' }}>No clients found.</Typography>}
              </Stack>
            </Grid>
            <Grid item xs={12} md={8}>
              <Stack sx={{ height: '100%' }}>
                <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}><Typography sx={{ fontWeight: 900 }}>{selectedClient?.name || 'Select a client'}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{selectedClient?.phone || 'Phone number required for real sending'}</Typography></Box>
                <Stack spacing={1.25} sx={{ p: 2, flex: 1, overflow: 'auto' }}>
                  {selectedMessages.map((item) => <Box key={item._id || item.id} sx={{ alignSelf: item.direction === 'incoming' ? 'flex-start' : 'flex-end', maxWidth: '75%', p: 1.25, borderRadius: 2, bgcolor: item.direction === 'incoming' ? 'action.hover' : 'primary.main', color: item.direction === 'incoming' ? 'text.primary' : 'primary.contrastText' }}><Typography sx={{ fontSize: 13 }}>{item.message}</Typography><Typography sx={{ fontSize: 10, opacity: 0.75 }}>{item.status || 'logged'}</Typography></Box>)}
                  {!selectedMessages.length && <Typography sx={{ color: 'text.secondary' }}>No messages for this client.</Typography>}
                </Stack>
                <Divider />
                <Stack direction="row" spacing={1} sx={{ p: 2 }}>
                  <TextField disabled={!selectedClient} fullWidth size="small" placeholder="Type message..." value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') sendMessage(); }} />
                  <Button disabled={!selectedClient || !message.trim()} variant="contained" startIcon={<SendIcon />} onClick={sendMessage}>Send</Button>
                </Stack>
              </Stack>
            </Grid>
          </Grid>
        )}

        {tab === 1 && <Stack spacing={1} sx={{ p: 2 }}>{messages.map((item) => <Card key={item._id || item.id} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" spacing={2}><Box><Typography sx={{ fontWeight: 800 }}>{item.client || item.phone}</Typography><Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{item.message}</Typography></Box><Chip size="small" color={statusColor(item.status)} label={item.status || 'logged'} /></Stack></Card>)}{!messages.length && <Typography sx={{ color: 'text.secondary' }}>No WhatsApp logs yet.</Typography>}</Stack>}

        {tab === 2 && <Stack spacing={1.5} sx={{ p: 2 }}><Typography sx={{ color: 'text.secondary' }}>Templates are stored in MongoDB and used by automation jobs. Add or edit templates from backend API /api/whatsapp/templates.</Typography></Stack>}
      </Card>
    </Box>
  );
};

export default WhatsAppPage;
