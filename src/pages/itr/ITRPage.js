import React, { useEffect, useState } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, TextField, InputAdornment, Avatar, Drawer, IconButton, Divider, LinearProgress, Skeleton, Select, MenuItem, FormControl, InputLabel, FormControlLabel, Switch } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { fetchITRFilings, setSelected, updateStatus, updateFiling, removeFiling, addFiling } from '@/redux/slices/itrSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';
import StatCard from '@/components/common/StatCard';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import WarningIcon from '@mui/icons-material/Warning';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import AutorenewIcon from '@mui/icons-material/Autorenew';

const statusCfg = {
  filed:        { label: 'Filed',        color: '#10B981', bg: 'rgba(16,185,129,0.1)', icon: CheckCircleIcon },
  processing:   { label: 'Processing',   color: '#6366F1', bg: 'rgba(99,102,241,0.1)', icon: AutorenewIcon   },
  pending:      { label: 'Pending',      color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', icon: PendingIcon     },
  docs_pending: { label: 'Docs Pending', color: '#06B6D4', bg: 'rgba(6,182,212,0.1)',  icon: UploadFileIcon  },
  overdue:      { label: 'Overdue',      color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  icon: WarningIcon     },
};

const DocBadge = ({ received }) => (
  <Chip size="small" label={received ? 'Docs Received' : 'Docs Pending'} sx={{ fontSize: 10, fontWeight: 600, bgcolor: received ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)', color: received ? '#10B981' : '#F59E0B' }} />
);

const ITRDrawer = ({ filing, onClose }) => {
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
      documents: Array.isArray(filing.documents) ? filing.documents.join(', ') : filing.documents || '',
      pendingFees: filing.pendingFees ?? 0,
      income: filing.income ?? '',
      taxPayable: filing.taxPayable ?? '',
      refund: filing.refund ?? '',
      filedDate: filing.filedDate || '',
    });
  }, [filing]);

  const handleFieldChange = (field, value) => setEditable(prev => ({ ...prev, [field]: value }));

  const handleSave = () => {
    if (!editable.client.trim() || !editable.dueDate.trim() || !editable.assignee.trim()) {
      dispatch(showSnackbar({ message: 'Fill required fields before saving.', severity: 'warning' }));
      return;
    }

    dispatch(updateFiling({
      id: filing._id || filing.id,
      changes: {
        ...editable,
        income: editable.income ? Number(editable.income) : null,
        taxPayable: editable.taxPayable ? Number(editable.taxPayable) : null,
        refund: editable.refund ? Number(editable.refund) : null,
        pendingFees: Number(editable.pendingFees || 0),
        documents: editable.documents ? editable.documents.split(',').map(d => d.trim()).filter(Boolean) : [],
      },
    }));
    dispatch(showSnackbar({ message: 'ITR case updated successfully.', severity: 'success' }));
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete ITR case for ${filing.client}? This cannot be undone.`)) return;
    dispatch(removeFiling(filing._id || filing.id));
    dispatch(showSnackbar({ message: 'ITR case deleted.', severity: 'info' }));
    onClose();
  };

  const handleStatusQuickUpdate = (status) => {
    dispatch(updateStatus({ id: filing._id || filing.id, status }));
    setEditable(prev => ({ ...prev, status }));
    dispatch(showSnackbar({ message: `Status updated to ${statusCfg[status].label}.`, severity: 'success' }));
  };

  if (!filing || editable === null) return null;

  const sc = statusCfg[editable.status] || statusCfg.pending;

  return (
    <Drawer anchor="right" open={Boolean(filing)} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>ITR Filing Details</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button startIcon={<SaveIcon />} variant="contained" size="small" onClick={handleSave}>Save</Button>
          <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
        </Box>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, mb: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ width: 48, height: 48, bgcolor: '#6366F1', fontWeight: 700 }}>{editable.client.split(' ').map(n => n[0]).join('')}</Avatar>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: 17 }}>{editable.client || 'New client'}</Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{editable.ay} — {editable.itrType}</Typography>
            <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
              <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 600, fontSize: 11 }} />
              <DocBadge received={editable.documentsReceived} />
            </Box>
          </Box>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}><TextField label="Client" value={editable.client} onChange={e => handleFieldChange('client', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Assignee" value={editable.assignee} onChange={e => handleFieldChange('assignee', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Assessment Year" value={editable.ay} onChange={e => handleFieldChange('ay', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth>
              <InputLabel>ITR Type</InputLabel>
              <Select value={editable.itrType} label="ITR Type" onChange={e => handleFieldChange('itrType', e.target.value)}>
                <MenuItem value="ITR-1">ITR-1</MenuItem>
                <MenuItem value="ITR-2">ITR-2</MenuItem>
                <MenuItem value="ITR-3">ITR-3</MenuItem>
                <MenuItem value="ITR-4">ITR-4</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}><TextField label="Due Date" type="date" value={editable.dueDate} onChange={e => handleFieldChange('dueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Filed Date" type="date" value={editable.filedDate} onChange={e => handleFieldChange('filedDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Income" value={editable.income} onChange={e => handleFieldChange('income', e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">Rs</InputAdornment> }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Tax Payable" value={editable.taxPayable} onChange={e => handleFieldChange('taxPayable', e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">Rs</InputAdornment> }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Refund" value={editable.refund} onChange={e => handleFieldChange('refund', e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">Rs</InputAdornment> }} fullWidth /></Grid>
          <Grid item xs={12} sm={6}><TextField label="Pending Fees" value={editable.pendingFees} onChange={e => handleFieldChange('pendingFees', e.target.value)} InputProps={{ startAdornment: <InputAdornment position="start">Rs</InputAdornment> }} fullWidth /></Grid>
          <Grid item xs={12}><TextField label="Documents (comma separated)" value={editable.documents} onChange={e => handleFieldChange('documents', e.target.value)} fullWidth /></Grid>
          <Grid item xs={12}><TextField label="Notes" value={editable.notes} onChange={e => handleFieldChange('notes', e.target.value)} multiline rows={3} fullWidth /></Grid>
          <Grid item xs={12}><FormControlLabel control={<Switch checked={editable.documentsReceived} onChange={e => handleFieldChange('documentsReceived', e.target.checked)} />} label="Documents received" /></Grid>
          <Grid item xs={12}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select value={editable.status} label="Status" onChange={e => handleFieldChange('status', e.target.value)}>
                {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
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
        <Button variant="contained" fullWidth startIcon={<WhatsAppIcon />} sx={{ fontWeight: 600, bgcolor: '#25D366', '&:hover': { bgcolor: '#1ea952' } }} onClick={() => dispatch(showSnackbar({ message: `WhatsApp reminder sent to ${editable.client}`, severity: 'success' }))}>Send WA Reminder</Button>
        <Button variant="outlined" fullWidth startIcon={<UploadFileIcon />} onClick={() => dispatch(showSnackbar({ message: 'Document request sent!', severity: 'info' }))} sx={{ fontWeight: 600 }}>Request Docs</Button>
        <Button variant="outlined" color="error" startIcon={<DeleteIcon />} onClick={handleDelete} sx={{ fontWeight: 600 }}>Delete Case</Button>
      </Box>
    </Drawer>
  );
};

const ITRPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const { filings, loading, selected } = useSelector(s => s.itr);
  const [newDrawerOpen, setNewDrawerOpen] = useState(false);
  const [newFiling, setNewFiling] = useState({ client: '', ay: 'AY 2024-25', itrType: 'ITR-4', dueDate: '', assignee: '', status: 'pending', documentsReceived: false, documents: '', notes: '', income: '', taxPayable: '', refund: '', pendingFees: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const handleNewFilingChange = (field, value) => {
    setNewFiling(prev => ({ ...prev, [field]: value }));
  };

  const handleCreateFiling = () => {
    if (!newFiling.client.trim() || !newFiling.dueDate.trim() || !newFiling.assignee.trim()) {
      dispatch(showSnackbar({ message: 'Please complete required fields for the new ITR case.', severity: 'warning' }));
      return;
    }
    dispatch(addFiling({
      ...newFiling,
      income: newFiling.income ? Number(newFiling.income) : null,
      taxPayable: newFiling.taxPayable ? Number(newFiling.taxPayable) : null,
      refund: newFiling.refund ? Number(newFiling.refund) : null,
      pendingFees: Number(newFiling.pendingFees || 0),
      filedDate: newFiling.filedDate || (newFiling.status === 'filed' ? new Date().toISOString().slice(0, 10) : null),
      documents: newFiling.documents ? newFiling.documents.split(',').map(d => d.trim()).filter(Boolean) : [],
    }));
    setNewDrawerOpen(false);
    setNewFiling({ client: '', ay: 'AY 2024-25', itrType: 'ITR-4', dueDate: '', assignee: '', status: 'pending', documentsReceived: false, documents: '', notes: '', income: '', taxPayable: '', refund: '', pendingFees: 0 });
    dispatch(showSnackbar({ message: 'New ITR case created successfully.', severity: 'success' }));
  };

  useEffect(() => { dispatch(fetchITRFilings()); }, [dispatch]);

  const filtered = filings.filter(f => {
    const ms = search.toLowerCase();
    return (f.client.toLowerCase().includes(ms) || f.itrType.toLowerCase().includes(ms)) && (statusFilter === 'all' || f.status === statusFilter);
  });

  const stats = { total: filings.length, filed: filings.filter(f => f.status === 'filed').length, pending: filings.filter(f => ['pending','docs_pending'].includes(f.status)).length, overdue: filings.filter(f => f.status === 'overdue').length };
  const progress = stats.total > 0 ? Math.round(stats.filed / stats.total * 100) : 0;

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: "'Fraunces',serif" }}>ITR Filing Workflow</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>End-to-end Income Tax Return management for all clients</Typography>
        </Box>
        <Button variant="contained" startIcon={<ReceiptLongIcon />} onClick={() => setNewDrawerOpen(true)}>+ New ITR Case</Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard title="Total ITRs" value={stats.total} icon={ReceiptLongIcon} color="#6366F1" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Filed" value={stats.filed} icon={CheckCircleIcon} color="#10B981" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Pending" value={stats.pending} icon={PendingIcon} color="#F59E0B" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Overdue" value={stats.overdue} icon={WarningIcon} color="#EF4444" loading={loading} /></Grid>
      </Grid>

      <Card sx={{ p: 2.5, mb: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>AY 2024-25 — Filing Completion</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: 20, color: '#6366F1' }}>{progress}%</Typography>
        </Box>
        <LinearProgress variant="determinate" value={progress} sx={{ height: 10, borderRadius: 5, bgcolor: 'rgba(99,102,241,0.1)', '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg,#6366F1,#8B5CF6)', borderRadius: 5 } }} />
        <Box sx={{ display: 'flex', gap: 3, mt: 1.5, flexWrap: 'wrap' }}>
          {Object.entries(statusCfg).map(([k, v]) => (
            <Box key={k} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
              <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: v.color }} />
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{v.label}: <strong>{filings.filter(f => f.status === k).length}</strong></Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField placeholder="Search by client or ITR type..." size="small" value={search} onChange={e => setSearch(e.target.value)} sx={{ flex: 1, minWidth: 200 }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> }} />
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel>Filter Status</InputLabel>
            <Select value={statusFilter} label="Filter Status" onChange={e => setStatusFilter(e.target.value)}>
              <MenuItem value="all">All Status</MenuItem>
              {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
            </Select>
          </FormControl>
          <Chip label={`${filtered.length} records`} variant="outlined" sx={{ fontWeight: 600 }} />
        </Box>
      </Card>

      <Card sx={{ overflow: 'hidden' }}>
        <Box sx={{ overflowX: 'auto' }}>
          <Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontFamily: "'Outfit',sans-serif" }}>
            <Box component="thead" sx={{ bgcolor: isDark ? 'rgba(241,245,249,0.03)' : 'rgba(15,23,42,0.02)' }}>
              <Box component="tr">
                {['Client','Assessment Year','ITR Form','Due Date','Assignee','Documents','Status','Actions'].map(h => (
                  <Box component="th" key={h} sx={{ textAlign: 'left', px: 2, py: 1.5, fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: "'JetBrains Mono',monospace", whiteSpace: 'nowrap', borderBottom: `2px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}` }}>{h}</Box>
                ))}
              </Box>
            </Box>
            <Box component="tbody">
              {loading ? Array(5).fill(0).map((_, i) => (
                <Box component="tr" key={i}>{Array(8).fill(0).map((_, j) => <Box component="td" key={j} sx={{ px: 2, py: 1.5 }}><Skeleton height={28} /></Box>)}</Box>
              )) : filtered.map(f => {
                const sc = statusCfg[f.status] || statusCfg.pending;
                const Icon = sc.icon;
                return (
                  <Box component="tr" key={f._id || f.id} onClick={() => dispatch(setSelected(f))} sx={{ borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.04)' : 'rgba(15,23,42,0.05)'}`, cursor: 'pointer', '&:hover': { bgcolor: isDark ? 'rgba(241,245,249,0.02)' : 'rgba(15,23,42,0.02)' }, transition: 'background 0.15s' }}>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Avatar sx={{ width: 30, height: 30, bgcolor: '#6366F1', fontSize: 11, fontWeight: 700 }}>{f.client.split(' ').map(n => n[0]).join('')}</Avatar>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{f.client}</Typography>
                      </Box>
                    </Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 12, color: 'text.secondary', fontFamily: "'JetBrains Mono',monospace" }}>{f.ay}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><Chip label={f.itrType} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.08)', color: '#818CF8', fontWeight: 700, fontSize: 11 }} /></Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 12, color: f.status === 'overdue' ? '#EF4444' : 'text.secondary', fontWeight: f.status === 'overdue' ? 700 : 400, fontFamily: "'JetBrains Mono',monospace" }}>{f.dueDate}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5, fontSize: 12, color: 'text.secondary' }}>{f.assignee.split(' ')[0]}</Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><DocBadge received={f.documentsReceived} /></Box>
                    <Box component="td" sx={{ px: 2, py: 1.5 }}><Chip label={sc.label} size="small" icon={<Icon sx={{ fontSize: '14px !important' }} />} sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 600, fontSize: 11, '& .MuiChip-icon': { color: `${sc.color} !important` } }} /></Box>
                    <Box component="td" sx={{ px: 1, py: 1.5 }} onClick={e => e.stopPropagation()}>
                      <Box sx={{ display: 'flex', gap: 0.5 }}>
                        <IconButton size="small" onClick={() => dispatch(setSelected(f))}><EditIcon sx={{ fontSize: 16 }} /></IconButton>
                        <IconButton size="small" sx={{ color: '#25D366' }} onClick={() => dispatch(showSnackbar({ message: `WA sent to ${f.client}`, severity: 'success' }))}><WhatsAppIcon sx={{ fontSize: 16 }} /></IconButton>
                        <IconButton size="small" color="error" onClick={() => {
                          if (!window.confirm(`Delete ITR filing for ${f.client}?`)) return;
                          dispatch(removeFiling(f._id || f.id));
                          if (selected?._id === (f._id || f.id)) dispatch(setSelected(null));
                          dispatch(showSnackbar({ message: 'ITR case deleted.', severity: 'info' }));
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
      <ITRDrawer filing={selected} onClose={() => dispatch(setSelected(null))} />
      <Drawer anchor="right" open={newDrawerOpen} onClose={() => setNewDrawerOpen(false)} PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>New ITR Filing</Typography>
          <IconButton size="small" onClick={() => setNewDrawerOpen(false)}><CloseIcon /></IconButton>
        </Box>
        <Box sx={{ display: 'grid', gap: 2 }}>
          <TextField label="Client Name" value={newFiling.client} onChange={e => handleNewFilingChange('client', e.target.value)} fullWidth />
          <FormControl fullWidth>
            <InputLabel>ITR Type</InputLabel>
            <Select value={newFiling.itrType} label="ITR Type" onChange={e => handleNewFilingChange('itrType', e.target.value)}>
              <MenuItem value="ITR-1">ITR-1</MenuItem>
              <MenuItem value="ITR-2">ITR-2</MenuItem>
              <MenuItem value="ITR-3">ITR-3</MenuItem>
              <MenuItem value="ITR-4">ITR-4</MenuItem>
            </Select>
          </FormControl>
          <TextField label="Assessment Year" value={newFiling.ay} onChange={e => handleNewFilingChange('ay', e.target.value)} fullWidth />
          <TextField label="Due Date" type="date" value={newFiling.dueDate} onChange={e => handleNewFilingChange('dueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Assignee" value={newFiling.assignee} onChange={e => handleNewFilingChange('assignee', e.target.value)} fullWidth />
          <TextField label="Expected Income" value={newFiling.income} onChange={e => handleNewFilingChange('income', e.target.value)} fullWidth />
          <TextField label="Tax Payable" value={newFiling.taxPayable} onChange={e => handleNewFilingChange('taxPayable', e.target.value)} fullWidth />
          <TextField label="Refund" value={newFiling.refund} onChange={e => handleNewFilingChange('refund', e.target.value)} fullWidth />
          <TextField label="Pending Fees" value={newFiling.pendingFees} onChange={e => handleNewFilingChange('pendingFees', e.target.value)} fullWidth />
          <FormControl fullWidth>
            <InputLabel>Status</InputLabel>
            <Select value={newFiling.status} label="Status" onChange={e => handleNewFilingChange('status', e.target.value)}>
              {Object.entries(statusCfg).map(([k, v]) => <MenuItem key={k} value={k}>{v.label}</MenuItem>)}
            </Select>
          </FormControl>
          <FormControlLabel control={<Switch checked={newFiling.documentsReceived} onChange={e => handleNewFilingChange('documentsReceived', e.target.checked)} />} label="Documents received" />
          <TextField label="Filed Date" type="date" value={newFiling.filedDate || ''} onChange={e => handleNewFilingChange('filedDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth />
          <TextField label="Documents (comma separated)" value={newFiling.documents} onChange={e => handleNewFilingChange('documents', e.target.value)} fullWidth />
          <TextField label="Notes" value={newFiling.notes} onChange={e => handleNewFilingChange('notes', e.target.value)} multiline rows={3} fullWidth />
          <Button variant="contained" size="large" onClick={handleCreateFiling}>Create ITR Case</Button>
        </Box>
      </Drawer>
    </Box>
  );
};
export default ITRPage;
