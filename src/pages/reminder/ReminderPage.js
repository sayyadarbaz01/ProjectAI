import React, { useState, useEffect } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, IconButton, Switch, Tooltip, Skeleton, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useDispatch } from 'react-redux';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { remindersAPI, whatsappAPI } from '@/services/api';
import StatCard from '@/components/common/StatCard';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import ScheduleIcon             from '@mui/icons-material/Schedule';
import CheckCircleIcon          from '@mui/icons-material/CheckCircle';
import AddAlarmIcon             from '@mui/icons-material/AddAlarm';
import WhatsAppIcon             from '@mui/icons-material/WhatsApp';
import EmailIcon                from '@mui/icons-material/Email';
import DeleteIcon               from '@mui/icons-material/Delete';
import EditIcon                 from '@mui/icons-material/Edit';

const priorityColor = { high: '#EF4444', medium: '#F59E0B', low: '#10B981' };
const typeColor     = { gst: '#6366F1', itr: '#06B6D4', tax: '#F59E0B', tds: '#8B5CF6', doc: '#10B981', other: '#94A3B8' };

const ReminderPage = () => {
  const theme  = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('all');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await remindersAPI.getAll();
        setReminders(data);
      } catch {
        dispatch(showSnackbar({ message: 'Failed to load reminders', severity: 'error' }));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [dispatch]);

  const reloadReminders = async () => {
    const data = await remindersAPI.getAll();
    setReminders(data || []);
  };

  const handleAdd = async () => {
    const title = window.prompt('Reminder title', 'Client follow-up');
    if (!title) return;
    const client = window.prompt('Client name');
    if (!client) return;
    const dueDate = window.prompt('Due date YYYY-MM-DD', new Date().toISOString().slice(0, 10));
    try {
      const created = await remindersAPI.create({ title, client, dueDate, type: 'other', priority: 'medium', status: 'pending', channel: 'whatsapp' });
      setReminders((prev) => [created, ...prev]);
      dispatch(showSnackbar({ message: 'Reminder created in MongoDB.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Failed to create reminder', severity: 'error' }));
    }
  };

  const handleEdit = async (reminder) => {
    const title = window.prompt('Edit title', reminder.title);
    if (!title) return;
    const dueDate = window.prompt('Edit due date YYYY-MM-DD', reminder.dueDate);
    if (!dueDate) return;
    try {
      const updated = await remindersAPI.update(reminder._id, { title, dueDate });
      setReminders((prev) => prev.map((r) => r._id === updated._id ? updated : r));
      dispatch(showSnackbar({ message: 'Reminder updated in MongoDB.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Failed to update reminder', severity: 'error' }));
    }
  };

  const handleSend = async (reminder) => {
    try {
      if (reminder.channel === 'whatsapp' || reminder.channel === 'both') {
        await whatsappAPI.sendMessage({
          clientId: reminder.clientId,
          client: reminder.client,
          phone: reminder.phone || '',
          type: 'reminder',
          message: reminder.notes || `${reminder.title} is due on ${reminder.dueDate}. Please complete the required action.`,
        });
      }
      const updated = await remindersAPI.update(reminder._id, { status: 'sent' });
      setReminders((prev) => prev.map((r) => r._id === updated._id ? updated : r));
      dispatch(showSnackbar({ message: `Reminder sent/logged via ${reminder.channel}.`, severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || 'Failed to send reminder', severity: 'error' }));
    }
  };

  const handleDelete = async (id) => {
    try {
      await remindersAPI.remove(id);
      setReminders((prev) => prev.filter((r) => r._id !== id));
      dispatch(showSnackbar({ message: 'Reminder deleted', severity: 'info' }));
    } catch {
      dispatch(showSnackbar({ message: 'Failed to delete reminder', severity: 'error' }));
    }
  };

  const filtered = filter === 'all' ? reminders : reminders.filter((r) => r.status === filter);
  const pending  = reminders.filter((r) => r.status === 'pending').length;
  const sent     = reminders.filter((r) => r.status === 'sent').length;
  const scheduled= reminders.filter((r) => r.status === 'scheduled').length;

  return (
    <Box>
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800 }}>Smart Reminders</Typography>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Automated WhatsApp & Email client reminders</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddAlarmIcon />} sx={{ fontWeight: 700, borderRadius: 2 }}
          onClick={handleAdd}>
          Add Reminder
        </Button>
      </Box>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {[
          { title: 'Pending Reminders', value: pending,   subtitle: 'Not sent yet',  icon: NotificationsActiveIcon, color: '#F59E0B', trend: null },
          { title: 'Sent Today',        value: sent,      subtitle: 'Via WA/Email',  icon: CheckCircleIcon,         color: '#10B981', trend: null },
          { title: 'Scheduled',         value: scheduled, subtitle: 'Auto reminders',icon: ScheduleIcon,            color: '#6366F1', trend: null },
          { title: 'Total Active',      value: reminders.length, subtitle: 'All reminders', icon: AddAlarmIcon,     color: '#06B6D4', trend: null },
        ].map((s, i) => (
          <Grid item xs={12} sm={6} lg={3} key={i}><StatCard {...s} loading={loading} /></Grid>
        ))}
      </Grid>

      <Box sx={{ display: 'flex', gap: 1, mb: 2.5, flexWrap: 'wrap' }}>
        {['all', 'pending', 'sent', 'scheduled'].map((f) => (
          <Chip key={f} label={f.charAt(0).toUpperCase() + f.slice(1)} onClick={() => setFilter(f)}
            variant={filter === f ? 'filled' : 'outlined'}
            sx={{ fontWeight: 600, cursor: 'pointer', ...(filter === f && { bgcolor: '#6366F1', color: '#fff' }) }} />
        ))}
      </Box>

      <Grid container spacing={2}>
        {loading
          ? Array(6).fill(0).map((_, i) => (
            <Grid item xs={12} md={6} lg={4} key={i}>
              <Skeleton variant="rectangular" height={160} sx={{ borderRadius: 3 }} />
            </Grid>
          ))
          : filtered.map((reminder) => (
            <Grid item xs={12} md={6} lg={4} key={reminder._id}>
              <Card sx={{ p: 2.5, borderRadius: 3, border: `1px solid ${priorityColor[reminder.priority] || '#6366F1'}22`, transition: 'all 0.2s', '&:hover': { boxShadow: theme.shadows[6], transform: 'translateY(-2px)' } }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
                  <Box>
                    <Chip label={(reminder.type || 'other').toUpperCase()} size="small"
                      sx={{ bgcolor: `${typeColor[reminder.type] || '#94A3B8'}18`, color: typeColor[reminder.type] || '#94A3B8', fontWeight: 700, fontSize: 10, mb: 0.75 }} />
                    <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{reminder.title}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{reminder.client}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    <Tooltip title="Edit">
                      <IconButton size="small" onClick={() => handleEdit(reminder)}><EditIcon fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={() => handleDelete(reminder._id)}><DeleteIcon fontSize="small" /></IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                <Box sx={{ display: 'flex', gap: 1, mb: 1.5, flexWrap: 'wrap' }}>
                  <Chip label={`Due: ${reminder.dueDate}`} size="small" sx={{ fontSize: 11 }} />
                  <Chip label={reminder.priority} size="small" sx={{ bgcolor: `${priorityColor[reminder.priority]}18`, color: priorityColor[reminder.priority], fontWeight: 600, fontSize: 11 }} />
                  <Chip label={reminder.status} size="small" sx={{ bgcolor: reminder.status === 'sent' ? 'rgba(16,185,129,0.1)' : reminder.status === 'scheduled' ? 'rgba(99,102,241,0.1)' : 'rgba(245,158,11,0.1)', color: reminder.status === 'sent' ? '#10B981' : reminder.status === 'scheduled' ? '#6366F1' : '#F59E0B', fontWeight: 600, fontSize: 11 }} />
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {(reminder.channel === 'whatsapp' || reminder.channel === 'both') && (
                      <Chip icon={<WhatsAppIcon sx={{ fontSize: 14 }} />} label="WA" size="small" sx={{ bgcolor: 'rgba(37,211,102,0.1)', color: '#25D166', fontWeight: 600, fontSize: 10 }} />
                    )}
                    {(reminder.channel === 'email' || reminder.channel === 'both') && (
                      <Chip icon={<EmailIcon sx={{ fontSize: 14 }} />} label="Email" size="small" sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#6366F1', fontWeight: 600, fontSize: 10 }} />
                    )}
                  </Box>
                  {reminder.status === 'pending' && (
                    <Button size="small" variant="contained" onClick={() => handleSend(reminder)}
                      sx={{ fontSize: 11, fontWeight: 700, py: 0.4, px: 1.5, borderRadius: 1.5, bgcolor: '#6366F1', '&:hover': { bgcolor: '#4F46E5' } }}>
                      Send Now
                    </Button>
                  )}
                </Box>
              </Card>
            </Grid>
          ))}
        {!loading && filtered.length === 0 && (
          <Grid item xs={12}>
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <NotificationsActiveIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 2 }} />
              <Typography sx={{ fontWeight: 700, color: 'text.secondary' }}>No reminders found</Typography>
            </Box>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default ReminderPage;
