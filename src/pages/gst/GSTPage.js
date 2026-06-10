import React, { useEffect, useState } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, TextField, InputAdornment, Avatar, Drawer, IconButton, LinearProgress, Skeleton, Select, MenuItem, FormControl, InputLabel, FormControlLabel, Switch } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { fetchGSTFilings, setSelectedGST, updateGSTStatus, updateFiling, removeGSTFiling, addGSTFiling } from '@/redux/slices/gstSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';
import StatCard from '@/components/common/StatCard';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import WarningIcon from '@mui/icons-material/Warning';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import AddIcon from '@mui/icons-material/Add';

const statusCfg = {
  filed:      { label: 'Filed',      color: '#10B981', bg: 'rgba(16,185,129,0.1)', icon: CheckCircleIcon },
  processing: { label: 'Processing', color: '#6366F1', bg: 'rgba(99,102,241,0.1)', icon: AutorenewIcon   },
  pending:    { label: 'Pending',    color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', icon: PendingIcon     },
  overdue:    { label: 'Overdue',    color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  icon: WarningIcon     },
};

const GSTDrawer = ({ filing, onClose }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const [editable, setEditable] = useState(null);

  useEffect(() => {
    if (!filing) {
      setEditable(null);
      return;
    }
    setEditable({
      ...filing,
      filedDate: filing.filedDate || '',
      taxAmount: filing.taxAmount != null ? filing.taxAmount : '',
      status: filing.status || 'pending',
    });
  }, [filing]);

  const handleFieldChange = (field, value) => setEditable(prev => ({ ...prev, [field]: value }));

  const handleSave = () => {
    if (!editable.client.trim() || !editable.gstNumber.trim() || !editable.period.trim() || !editable.dueDate.trim() || !editable.assignee.trim()) {
      dispatch(showSnackbar({ message: 'Please complete required fields before saving.', severity: 'warning' }));
      return;
    }
    dispatch(updateFiling({
      id: filing._id || filing.id,
      changes: {
        ...editable,
        taxAmount: Number(editable.taxAmount || 0),
        filedDate: editable.filedDate || null,
      },
    }));
    dispatch(showSnackbar({ message: 'GST return updated successfully.', severity: 'success' }));
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete GST return for ${filing.client}? This action cannot be undone.`)) return;
    dispatch(removeGSTFiling(filing._id || filing.id));
    dispatch(showSnackbar({ message: 'GST return deleted.', severity: 'info' }));
    onClose();
  };

  const handleStatusQuickUpdate = (status) => {
    dispatch(updateFiling({ id: filing._id || filing.id, changes: { status, filedDate: status === 'filed' ? (editable.filedDate || new Date().toISOString().slice(0, 10)) : editable.filedDate || null } }));
    setEditable(prev => ({ ...prev, status, filedDate: status === 'filed' ? (prev.filedDate || new Date().toISOString().slice(0, 10)) : prev.filedDate }));
    dispatch(showSnackbar({ message: `GST status updated to ${statusCfg[status].label}.`, severity: 'success' }));
  };

  const handleFileNow = () => {
    if (!filing?._id && !filing?.id) return;
    dispatch(updateFiling({
      id: filing._id || filing.id,
      changes: {
        ...editable,
        status: 'processing',
        taxAmount: Number(editable.taxAmount || 0),
        filingStartedAt: new Date().toISOString(),
      },
    }));
    setEditable(prev => ({ ...prev, status: 'processing', filingStartedAt: new Date().toISOString() }));
    dispatch(showSnackbar({ message: 'GST filing moved to Processing. Use this button after documents are ready and you are starting the GST filing workflow.', severity: 'success' }));
  };

  if (!filing || !editable) return null;
  const sc = statusCfg[editable.status] || statusCfg.pending;

  return (
    <Drawer anchor="right" open={Boolean(filing)} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>GST Return Details</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<SaveIcon />} variant="contained" size="small" onClick={handleSave}>Save</Button>
          <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 48, height: 48, bgcolor: '#10B981', fontWeight: 700 }}>{editable.client.split(' ').map(n => n[0]).join('')}</Avatar>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{editable.client || 'New GST client'}</Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{editable.returnType} — {editable.period}</Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 600, fontSize: 11 }} />
              <Chip label={editable.frequency} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818CF8', fontWeight: 600, fontSize: 11 }} />
            </Box>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}><TextField label="Client" value={editable.client} onChange={e => handleFieldChange('client', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="GST Number" value={editable.gstNumber} onChange={e => handleFieldChange('gstNumber', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Return Type</InputLabel>
              <Select value={editable.returnType} label="Return Type" onChange={e => handleFieldChange('returnType', e.target.value)}>
                <MenuItem value="GSTR-1">GSTR-1</MenuItem>
                <MenuItem value="GSTR-3B">GSTR-3B</MenuItem>
                <MenuItem value="GSTR-4">GSTR-4</MenuItem>
                <MenuItem value="GSTR-9">GSTR-9</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}><TextField label="Period" value={editable.period} onChange={e => handleFieldChange('period', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Due Date" type="date" value={editable.dueDate} onChange={e => handleFieldChange('dueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Filed Date" type="date" value={editable.filedDate} onChange={e => handleFieldChange('filedDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Assignee" value={editable.assignee} onChange={e => handleFieldChange('assignee', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Tax Amount" value={editable.taxAmount} onChange={e => handleFieldChange('taxAmount', e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">Rs</InputAdornment> }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select value={editable.status} label="Status" onChange={e => handleFieldChange('status', e.target.value)}>
                {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>Frequency</InputLabel>
              <Select value={editable.frequency} label="Frequency" onChange={e => handleFieldChange('frequency', e.target.value)}>
                <MenuItem value="Monthly">Monthly</MenuItem>
                <MenuItem value="Quarterly">Quarterly</MenuItem>
                <MenuItem value="Annual">Annual</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Box>

      <Typography sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', mb: 1.5, textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: "'JetBrains Mono',monospace" }}>Status Quick Actions</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 3 }}>
        {Object.entries(statusCfg).map(([k, v]) => (
          <Chip key={k} label={v.label} size="small" onClick={() => handleStatusQuickUpdate(k)} sx={{ cursor: 'pointer', fontWeight: 600, fontSize: 11, bgcolor: editable.status === k ? v.bg : 'transparent', color: editable.status === k ? v.color : 'text.secondary', border: `1px solid ${editable.status === k ? v.color + '40' : 'rgba(148,163,184,0.2)'}`, '&:hover': { bgcolor: v.bg, color: v.color }, transition: 'all 0.15s ease' }} />
        ))}
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        <Button variant="contained" fullWidth startIcon={<WhatsAppIcon />} sx={{ fontWeight: 600, bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' } }} onClick={() => dispatch(showSnackbar({ message: `GST reminder sent to ${editable.client}`, severity: 'success' }))}>Send Reminder</Button>
        <Button variant="outlined" fullWidth onClick={handleFileNow} sx={{ fontWeight: 600 }}>File Now</Button>
        <Button variant="outlined" color="error" startIcon={<DeleteIcon />} fullWidth onClick={handleDelete} sx={{ fontWeight: 600 }}>Delete Return</Button>
      </Box>
    </Drawer>
  );
};

const GSTPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const { filings, loading, selectedGST: selected } = useSelector(s => s.gst);
  const [newGSTDrawer, setNewGSTDrawer] = useState(false);
  const [newGST, setNewGST] = useState({ client: '', gstNumber: '', returnType: 'GSTR-3B', period: '', dueDate: '', filedDate: '', assignee: '', status: 'pending', taxAmount: '', frequency: 'Monthly' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const handleNewGSTChange = (field, value) => setNewGST(prev => ({ ...prev, [field]: value }));
  const handleCreateGST = () => {
    if (!newGST.client.trim() || !newGST.gstNumber.trim() || !newGST.period.trim() || !newGST.dueDate.trim() || !newGST.assignee.trim()) {
      dispatch(showSnackbar({ message: 'Please fill all required fields to add the GST return.', severity: 'warning' }));
      return;
    }
    dispatch(addGSTFiling({
      ...newGST,
      taxAmount: newGST.taxAmount ? Number(newGST.taxAmount) : 0,
      filedDate: newGST.filedDate || null,
    }));
    setNewGSTDrawer(false);
    setNewGST({ client: '', gstNumber: '', returnType: 'GSTR-3B', period: '', dueDate: '', filedDate: '', assignee: '', status: 'pending', taxAmount: '', frequency: 'Monthly' });
    dispatch(showSnackbar({ message: 'New GST return added successfully.', severity: 'success' }));
  };

  useEffect(() => { dispatch(fetchGSTFilings()); }, [dispatch]);

  const filtered = filings.filter(f => {
    const ms = search.toLowerCase();
    return (f.client.toLowerCase().includes(ms) || f.returnType.toLowerCase().includes(ms) || f.gstNumber.toLowerCase().includes(ms)) && (statusFilter === 'all' || f.status === statusFilter);
  });

  const totalTax = filings.filter(f => f.status === 'filed').reduce((a, b) => a + (b.taxAmount || 0), 0);
  const stats = { total: filings.length, filed: filings.filter(f => f.status === 'filed').length, pending: filings.filter(f => f.status === 'pending').length, overdue: filings.filter(f => f.status === 'overdue').length };

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: "'Fraunces',serif" }}>GST Return Management</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Track GSTR-1, GSTR-3B, GSTR-9 filings and due dates</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setNewGSTDrawer(true)}>+ Add GST Return</Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard title="Total Returns" value={stats.total} icon={AccountBalanceIcon} color="#10B981" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Filed" value={stats.filed} icon={CheckCircleIcon} color="#6366F1" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Pending" value={stats.pending} icon={PendingIcon} color="#F59E0B" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Tax Filed" value={`Rs ${(totalTax/1000).toFixed(0)}K`} icon={AccountBalanceIcon} color="#06B6D4" loading={loading} /></Grid>
      </Grid>

      {/* Due Dates Banner */}
      <Card sx={{ p: 2.5, mb: 2.5, background: 'linear-gradient(135deg,rgba(16,185,129,0.08),rgba(6,182,212,0.05))', border: '1px solid rgba(16,185,129,0.2)' }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14, mb: 1.5, color: '#10B981' }}>Upcoming GST Due Dates — December 2024</Typography>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {[{ date: 'Dec 11', label: 'GSTR-1 (Monthly)', color: '#6366F1' }, { date: 'Dec 13', label: 'GSTR-1 (QRMP)', color: '#06B6D4' }, { date: 'Dec 20', label: 'GSTR-3B (Monthly)', color: '#F59E0B' }, { date: 'Dec 22/24', label: 'GSTR-3B (QRMP)', color: '#10B981' }, { date: 'Dec 31', label: 'GSTR-9/9C (Annual)', color: '#EF4444' }].map(d => (
            <Box key={d.date} sx={{ px: 2, py: 1, borderRadius: 2, border: `1px solid ${d.color}30`, bgcolor: `${d.color}08` }}>
              <Typography sx={{ fontSize: 13, fontWeight: 800, color: d.color, fontFamily: "'JetBrains Mono',monospace" }}>{d.date}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{d.label}</Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField placeholder="Search by client, GST number, return type..." size="small" value={search} onChange={e => setSearch(e.target.value)} sx={{ flex: 1, minWidth: 220 }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> }} />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Filter Status</InputLabel>
            <Select value={statusFilter} label="Filter Status" onChange={e => setStatusFilter(e.target.value)}>
              <MenuItem value="all">All Status</MenuItem>
              {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
            </Select>
          </FormControl>
          <Chip label={`${filtered.length} returns`} variant="outlined" sx={{ fontWeight: 600 }} />
        </Box>
      </Card>

      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Outfit',sans-serif" }}>
            <Box component="thead" sx={{ bgcolor: isDark ? 'rgba(241,245,249,0.03)' : 'rgba(15,23,42,0.02)' }}>
              <Box component="tr">
                {['Client','GST Number','Return Type','Period','Due Date','Tax Amount','Frequency','Status','Actions'].map(h => (
                  <Box component="th" key={h} sx={{ textAlign: 'left', px: 2, py: 1.5, fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: "'JetBrains Mono',monospace", whiteSpace: 'nowrap', borderBottom: `2px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}` }}>{h}</Box>
                ))}
              </Box>
            </Box>
            <Box component="tbody">
              {loading ? Array(5).fill(0).map((_, i) => (
                <Box component="tr" key={i}>{Array(9).fill(0).map((_, j) => <Box component="td" key={j} sx={{ px: 2, py: 1.5 }}><Skeleton height={28} /></Box>)}</Box>
              )) : filtered.map(f => {
                const sc = statusCfg[f.status] || statusCfg.pending;
                return (
                  <Box component="tr" key={f._id || f.id} onClick={() => dispatch(setSelectedGST(f))} sx={{ borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.04)' : 'rgba(15,23,42,0.05)'}`, cursor: 'pointer', '&:hover': { bgcolor: isDark ? 'rgba(241,245,249,0.02)' : 'rgba(15,23,42,0.02)' }, transition: 'background 0.15s' }}>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ width: 30, height: 30, bgcolor: '#10B981', fontSize: 11, fontWeight: 700 }}>{f.client.split(' ').map(n => n[0]).join('')}</Avatar>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{f.client}</Typography>
                      </Box>
                    </Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 11, color: '#818CF8', fontFamily: "'JetBrains Mono',monospace" }}>{f.gstNumber}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><Chip label={f.returnType} size="small" sx={{ bgcolor: 'rgba(16,185,129,0.08)', color: '#10B981', fontWeight: 700, fontSize: 11 }} /></Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 12, color: 'text.secondary' }}>{f.period}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 12, color: f.status === 'overdue' ? '#EF4444' : 'text.secondary', fontWeight: f.status === 'overdue' ? 700 : 400, fontFamily: "'JetBrains Mono',monospace" }}>{f.dueDate}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 13, fontWeight: 700, color: '#10B981', fontFamily: "'JetBrains Mono',monospace" }}>Rs {(f.taxAmount || 0).toLocaleString()}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><Chip label={f.frequency} size="small" sx={{ fontSize: 10, bgcolor: 'rgba(99,102,241,0.08)', color: '#818CF8', fontWeight: 500 }} /></Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 600, fontSize: 11 }} /></Box>
                    <Box component="td" sx={{ px: 1, py: 1.5 }} onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton size="small" onClick={() => dispatch(setSelectedGST(f))}><EditIcon sx={{ fontSize: 16 }} /></IconButton>
                        <IconButton size="small" sx={{ color: '#25D366' }} onClick={() => dispatch(showSnackbar({ message: `GST reminder sent to ${f.client}`, severity: 'success' }))}><WhatsAppIcon sx={{ fontSize: 16 }} /></IconButton>
                        <IconButton size="small" color="error" onClick={() => {
                          if (!window.confirm(`Delete GST filing for ${f.client}?`)) return;
                          dispatch(removeGSTFiling(f._id || f.id));
                          if (selected?.id === f.id) dispatch(setSelectedGST(null));
                          dispatch(showSnackbar({ message: 'GST return deleted.', severity: 'info' }));
                        }}><DeleteIcon sx={{ fontSize: 16 }} /></IconButton>
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      </Card>
      <GSTDrawer filing={selected} onClose={() => dispatch(setSelectedGST(null))} />
      <Drawer anchor="right" open={newGSTDrawer} onClose={() => setNewGSTDrawer(false)} PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>New GST Return</Typography>
          <IconButton size="small" onClick={() => setNewGSTDrawer(false)}><CloseIcon /></IconButton>
        </Box>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <TextField label="Client Name" value={newGST.client} onChange={e => handleNewGSTChange('client', e.target.value)} fullWidth />
          <TextField label="GST Number" value={newGST.gstNumber} onChange={e => handleNewGSTChange('gstNumber', e.target.value)} fullWidth />
          <FormControl fullWidth>
            <InputLabel>Return Type</InputLabel>
            <Select value={newGST.returnType} label="Return Type" onChange={e => handleNewGSTChange('returnType', e.target.value)}>
              <MenuItem value="GSTR-1">GSTR-1</MenuItem>
              <MenuItem value="GSTR-3B">GSTR-3B</MenuItem>
              <MenuItem value="GSTR-9">GSTR-9</MenuItem>
              <MenuItem value="GSTR-4">GSTR-4</MenuItem>
            </Select>
          </FormControl>
          <TextField label="Period" value={newGST.period} onChange={e => handleNewGSTChange('period', e.target.value)} fullWidth />
          <TextField label="Due Date" type="date" value={newGST.dueDate} onChange={e => handleNewGSTChange('dueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Filed Date" type="date" value={newGST.filedDate} onChange={e => handleNewGSTChange('filedDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select value={newGST.status} label="Status" onChange={e => handleNewGSTChange('status', e.target.value)}>
              {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Assignee" value={newGST.assignee} onChange={e => handleNewGSTChange('assignee', e.target.value)} fullWidth />
          <TextField label="Tax Amount" value={newGST.taxAmount} onChange={e => handleNewGSTChange('taxAmount', e.target.value)} fullWidth />
          <FormControl fullWidth>
            <InputLabel>Frequency</InputLabel>
            <Select value={newGST.frequency} label="Frequency" onChange={e => handleNewGSTChange('frequency', e.target.value)}>
              <MenuItem value="Monthly">Monthly</MenuItem>
              <MenuItem value="Quarterly">Quarterly</MenuItem>
              <MenuItem value="Annual">Annual</MenuItem>
            </Select>
          </FormControl>
          <Button variant="contained" size="large" onClick={handleCreateGST}>Create GST Return</Button>
        </Box>
      </Drawer>
    </Box>
  );
};
export default GSTPage;
