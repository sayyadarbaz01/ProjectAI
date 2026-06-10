import React, { useEffect, useMemo, useState } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, Tabs, Tab, TextField, InputAdornment, Avatar, Drawer, IconButton, Divider, Select, MenuItem, FormControl, InputLabel, Skeleton } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { fetchITRFilings, setSelected, updateStatus as updateITRStatus, updateFiling as updateITRFiling, removeFiling as removeITRFiling, addFiling as addITRFiling } from '@/redux/slices/itrSlice';
import { fetchGSTFilings, setSelectedGST, updateGSTStatus, updateFiling as updateGSTFiling, removeGSTFiling, addGSTFiling } from '@/redux/slices/gstSlice';
import StatCard from '@/components/common/StatCard';
import SearchIcon from '@mui/icons-material/Search';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PendingIcon from '@mui/icons-material/Pending';
import WarningIcon from '@mui/icons-material/Warning';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/DeleteOutline';
import SaveIcon from '@mui/icons-material/Save';
import RefreshIcon from '@mui/icons-material/Refresh';
import styles from './StatusTrackerPage.module.css';

const statusConfig = {
  filed:        { label: 'Filed',        color: '#10B981', bg: 'rgba(16,185,129,0.1)', icon: CheckCircleIcon },
  processing:   { label: 'Processing',   color: '#6366F1', bg: 'rgba(99,102,241,0.1)', icon: AutorenewIcon   },
  pending:      { label: 'Pending',      color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', icon: PendingIcon     },
  docs_pending: { label: 'Docs Pending', color: '#06B6D4', bg: 'rgba(6,182,212,0.1)',  icon: AutorenewIcon   },
  overdue:      { label: 'Overdue',      color: '#EF4444', bg: 'rgba(239,68,68,0.1)',  icon: WarningIcon     },
};

const gstStatusOptions = ['all', 'filed', 'pending', 'processing', 'overdue'];
const itrStatusOptions = ['all', 'filed', 'processing', 'pending', 'docs_pending', 'overdue'];

const defaultGSTForm = { client: '', gstNumber: '', returnType: 'GSTR-3B', period: '', dueDate: '', filedDate: '', assignee: '', status: 'pending', taxAmount: '', frequency: 'Monthly' };
const defaultITRForm = { client: '', ay: 'AY 2024-25', itrType: 'ITR-1', dueDate: '', filedDate: '', assignee: '', income: '', taxPayable: '', refund: '', documents: '', documentsReceived: false, notes: '', pendingFees: '', status: 'pending' };

const FilingRow = ({ filing, type, onEdit, onDelete, onStatusUpdate }) => {
  const theme = useTheme();
  const sc = statusConfig[filing.status] || statusConfig.pending;
  const Icon = sc.icon;

  return (
    <Box
      className={styles.filingRow}
      sx={{
        borderColor: 'var(--border-color)',
        '&:hover': { borderColor: 'var(--hover-border)', backgroundColor: 'var(--hover-bg)' },
      }}
      style={{
        '--border-color': theme.palette.mode === 'dark' ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)',
        '--hover-border': `${sc.color}40`,
        '--hover-bg': `${sc.bg}30`,
      }}>
      <Box className={styles.filingIcon} sx={{ backgroundColor: sc.bg }}>
        <Icon sx={{ fontSize: 18, color: sc.color }} />
      </Box>
      <Box className={styles.filingInfo}>
        <Typography className={styles.filingClient}>{filing.client}</Typography>
        <Typography className={styles.filingMeta}>
          {type === 'gst' ? `${filing.returnType} • ${filing.period}` : `${filing.itrType} • ${filing.ay}`}
        </Typography>
      </Box>

      <Box className={styles.filingRight}>
        <Typography className={styles.filingLabel}>ASSIGNEE</Typography>
        <Typography className={styles.filingValue}>{filing.assignee}</Typography>
      </Box>

      {type === 'gst' ? (
        <Box className={styles.filingRight}>
          <Typography className={styles.filingLabel}>TAX AMT</Typography>
          <Typography className={styles.filingValue} sx={{ color: '#10B981' }}>₹{Number(filing.taxAmount || 0).toLocaleString()}</Typography>
        </Box>
      ) : (
        <Box className={styles.filingRight}>
          <Typography className={styles.filingLabel}>REFUND</Typography>
          <Typography className={styles.filingValue} sx={{ color: filing.refund ? '#06B6D4' : 'text.secondary' }}>₹{Number(filing.refund || 0).toLocaleString()}</Typography>
        </Box>
      )}

      <Box className={styles.filingRight}>
        <Typography className={styles.filingLabel}>DUE DATE</Typography>
        <Typography className={styles.filingValue} sx={{ color: filing.status === 'overdue' ? '#EF4444' : 'inherit' }}>{filing.dueDate || '—'}</Typography>
      </Box>

      <Chip label={sc.label} size="small" className={styles.statusChip} sx={{ backgroundColor: sc.bg, color: sc.color }} />

      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        {(filing.status === 'pending' || filing.status === 'overdue') && (
          <Button size="small" variant="outlined" className={styles.actionButton} sx={{ borderColor: `${sc.color}60`, color: sc.color }} onClick={() => onStatusUpdate(filing._id || filing.id)}>
            File Now
          </Button>
        )}
        <Button size="small" variant="contained" color="inherit" sx={{ minWidth: 36 }} onClick={() => onEdit(filing)}>
          <EditIcon sx={{ fontSize: 16 }} />
        </Button>
        <Button size="small" variant="contained" color="error" sx={{ minWidth: 36 }} onClick={() => onDelete(filing._id || filing.id)}>
          <DeleteIcon sx={{ fontSize: 16 }} />
        </Button>
      </Box>
    </Box>
  );
};

const StatusTrackerPage = () => {
  const theme = useTheme();
  const dispatch = useDispatch();
  const [tab, setTab] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [newDrawerOpen, setNewDrawerOpen] = useState(false);
  const [newForm, setNewForm] = useState(defaultGSTForm);
  const [editingForm, setEditingForm] = useState(null);
  const [isCreatingGST, setIsCreatingGST] = useState(true);

  const { filings: gstFilings, loading: gstLoading, selected: selectedGST } = useSelector((state) => state.gst);
  const { filings: itrFilings, loading: itrLoading, selected: selectedITR } = useSelector((state) => state.itr);

  useEffect(() => {
    dispatch(fetchGSTFilings());
    dispatch(fetchITRFilings());
  }, [dispatch]);

  useEffect(() => {
    if (selectedGST) {
      setEditingForm({
        ...selectedGST,
        taxAmount: selectedGST.taxAmount ?? '',
        filedDate: selectedGST.filedDate || '',
      });
      return;
    }
    if (selectedITR) {
      setEditingForm({
        ...selectedITR,
        income: selectedITR.income ?? '',
        taxPayable: selectedITR.taxPayable ?? '',
        refund: selectedITR.refund ?? '',
        pendingFees: selectedITR.pendingFees ?? 0,
        documents: Array.isArray(selectedITR.documents) ? selectedITR.documents.join(', ') : selectedITR.documents || '',
        filedDate: selectedITR.filedDate || '',
      });
      return;
    }
    setEditingForm(null);
  }, [selectedGST, selectedITR]);

  const stats = useMemo(() => {
    const total = gstFilings.length + itrFilings.length;
    const filed = gstFilings.filter((f) => f.status === 'filed').length + itrFilings.filter((f) => f.status === 'filed').length;
    const pending = gstFilings.filter((f) => f.status === 'pending').length + itrFilings.filter((f) => f.status === 'pending').length;
    const overdue = gstFilings.filter((f) => f.status === 'overdue').length + itrFilings.filter((f) => f.status === 'overdue').length;
    return { total, filed, pending, overdue };
  }, [gstFilings, itrFilings]);

  const gstProgress = Math.round((gstFilings.filter((f) => f.status === 'filed').length / Math.max(1, gstFilings.length)) * 100);

  const filingOptions = tab === 0 ? gstFilings : itrFilings;
  const isGSTTab = tab === 0;
  const filteredFilings = useMemo(() => {
    const query = search.trim().toLowerCase();
    return filingOptions.filter((filing) => {
      const matchesSearch = isGSTTab
        ? [filing.client, filing.gstNumber, filing.returnType, filing.assignee].some((value) => String(value || '').toLowerCase().includes(query))
        : [filing.client, filing.ay, filing.itrType, filing.assignee].some((value) => String(value || '').toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'all' || filing.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [filingOptions, search, statusFilter, isGSTTab]);

  const handleNewOpen = () => {
    const isGST = tab === 0;
    setIsCreatingGST(isGST);
    setNewForm(isGST ? defaultGSTForm : defaultITRForm);
    setNewDrawerOpen(true);
  };

  const handleCreate = () => {
    if (isCreatingGST) {
      if (!newForm.client.trim() || !newForm.gstNumber.trim() || !newForm.period.trim() || !newForm.dueDate.trim() || !newForm.assignee.trim()) {
        dispatch(showSnackbar({ message: 'Please fill all required GST fields.', severity: 'warning' }));
        return;
      }
      dispatch(addGSTFiling({ ...newForm, taxAmount: Number(newForm.taxAmount || 0), filedDate: newForm.filedDate || null }));
      dispatch(showSnackbar({ message: 'GST return created successfully.', severity: 'success' }));
    } else {
      if (!newForm.client.trim() || !newForm.ay.trim() || !newForm.itrType.trim() || !newForm.dueDate.trim() || !newForm.assignee.trim()) {
        dispatch(showSnackbar({ message: 'Please fill all required ITR fields.', severity: 'warning' }));
        return;
      }
      dispatch(addITRFiling({
        ...newForm,
        income: newForm.income ? Number(newForm.income) : null,
        taxPayable: newForm.taxPayable ? Number(newForm.taxPayable) : null,
        refund: newForm.refund ? Number(newForm.refund) : null,
        pendingFees: Number(newForm.pendingFees || 0),
        documents: newForm.documents ? newForm.documents.split(',').map((item) => item.trim()).filter(Boolean) : [],
      }));
      dispatch(showSnackbar({ message: 'ITR case created successfully.', severity: 'success' }));
    }
    setNewDrawerOpen(false);
  };

  const handleDelete = (id) => {
    const list = tab === 0 ? gstFilings : itrFilings;
    const filing = list.find((item) => item.id === id);
    if (!filing || !window.confirm(`Delete ${tab === 0 ? 'GST return' : 'ITR case'} for ${filing.client}?`)) return;
    if (tab === 0) {
      dispatch(removeGSTFiling(id));
      if (selectedGST?._id || selectedGST?.id === id) dispatch(setSelectedGST(null));
    } else {
      dispatch(removeITRFiling(id));
      if (selectedITR?._id || selectedITR?.id === id) dispatch(setSelected(null));
    }
    dispatch(showSnackbar({ message: `${tab === 0 ? 'GST return' : 'ITR case'} deleted.`, severity: 'info' }));
  };

  const handleSaveEdit = () => {
    if (!editingForm) return;
    if (selectedGST) {
      if (!editingForm.client.trim() || !editingForm.gstNumber.trim() || !editingForm.period.trim() || !editingForm.dueDate.trim() || !editingForm.assignee.trim()) {
        dispatch(showSnackbar({ message: 'Please complete required GST fields before saving.', severity: 'warning' }));
        return;
      }
      dispatch(updateGSTFiling({
        id: selectedGST.id,
        changes: {
          ...editingForm,
          taxAmount: Number(editingForm.taxAmount || 0),
          filedDate: editingForm.filedDate || null,
        },
      }));
      dispatch(showSnackbar({ message: 'GST return updated successfully.', severity: 'success' }));
    } else if (selectedITR) {
      if (!editingForm.client.trim() || !editingForm.ay.trim() || !editingForm.itrType.trim() || !editingForm.dueDate.trim() || !editingForm.assignee.trim()) {
        dispatch(showSnackbar({ message: 'Please complete required ITR fields before saving.', severity: 'warning' }));
        return;
      }
      dispatch(updateITRFiling({
        id: selectedITR.id,
        changes: {
          ...editingForm,
          income: editingForm.income ? Number(editingForm.income) : null,
          taxPayable: editingForm.taxPayable ? Number(editingForm.taxPayable) : null,
          refund: editingForm.refund ? Number(editingForm.refund) : null,
          pendingFees: Number(editingForm.pendingFees || 0),
          documents: editingForm.documents ? editingForm.documents.split(',').map((item) => item.trim()).filter(Boolean) : [],
          filedDate: editingForm.filedDate || null,
        },
      }));
      dispatch(showSnackbar({ message: 'ITR case updated successfully.', severity: 'success' }));
    }
  };

  const handleEdit = (filing) => {
    if (tab === 0) dispatch(setSelectedGST(filing));
    else dispatch(setSelected(filing));
  };

  const handleQuickFile = (id) => {
    const filing = filingOptions.find((item) => item.id === id);
    if (!filing) return;
    const nextStatus = filing.status === 'pending' ? 'processing' : 'filed';
    if (tab === 0) {
      dispatch(updateGSTFiling({ id, data: { status: nextStatus } }));
      dispatch(showSnackbar({ message: `GST status moved to ${statusConfig[nextStatus]?.label}.`, severity: 'success' }));
    } else {
      dispatch(updateITRFiling({ id, data: { status: nextStatus } }));
      dispatch(showSnackbar({ message: `ITR status moved to ${statusConfig[nextStatus]?.label}.`, severity: 'success' }));
    }
  };

  const statusItems = tab === 0 ? gstStatusOptions : itrStatusOptions;
  const activeList = tab === 0 ? gstFilings : itrFilings;

  return (
    <Box className={styles.root}>
      <Box className={styles.pageHeader}>
        <Box>
          <Typography variant="h5" className={styles.pageHeaderTitle}>Status Tracker</Typography>
          <Typography className={styles.pageHeaderSubtitle}>Track GST and ITR compliance in one unified workflow.</Typography>
        </Box>
        <Button variant="outlined" startIcon={<RefreshIcon />} className={styles.buttonSync} onClick={() => dispatch(showSnackbar({ message: 'Status tracker refreshed.', severity: 'success' }))}>
          Sync from Portal
        </Button>
      </Box>

      <Grid container spacing={2} className={styles.statsGrid}>
        <Grid item xs={6} sm={3}><StatCard title="Total Filings" value={stats.total} icon={ReceiptLongIcon} color="#6366F1" /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Filed" value={stats.filed} icon={CheckCircleIcon} color="#10B981" /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Pending" value={stats.pending} icon={PendingIcon} color="#F59E0B" /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Overdue" value={stats.overdue} icon={WarningIcon} color="#EF4444" /></Grid>
      </Grid>

      <Card className={styles.progressCard}>
        <Box className={styles.progressHeader}>
          <Typography className={styles.progressTitle}>GST Compliance Progress — Latest Cycle</Typography>
          <Typography className={styles.progressValue}>{gstProgress}%</Typography>
        </Box>
        <Box className={styles.progressBar}>
          <Box className={styles.progressFill} sx={{ width: `${gstProgress}%` }} />
        </Box>
        <Box className={styles.legendList}>
          {['filed', 'pending', 'overdue'].map((key) => (
            <Box key={key} className={styles.legendItem}>
              <Box className={styles.legendDot} sx={{ backgroundColor: statusConfig[key].color }} />
              <Typography className={styles.legendText}>{key}: <strong>{activeList.filter((f) => f.status === key).length}</strong></Typography>
            </Box>
          ))}
        </Box>
      </Card>

      <Card className={styles.card}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 2 }}>
          <Tabs value={tab} onChange={(_, newValue) => setTab(newValue)} className={styles.tabs}>
            <Tab className={styles.tabLabel} label={`GST Filings (${gstFilings.length})`} />
            <Tab className={styles.tabLabel} label={`ITR Filings (${itrFilings.length})`} />
          </Tabs>
          <Button variant="contained" onClick={handleNewOpen}>
            {tab === 0 ? '+ Add GST Return' : '+ Add ITR Case'}
          </Button>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 3 }}>
          <TextField
            placeholder="Search by client, return, assignee..."
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ minWidth: 240, flex: 1 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> }}
          />
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel>Status</InputLabel>
            <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
              {statusItems.map((status) => (
                <MenuItem key={status} value={status}>{status === 'all' ? 'All Status' : statusConfig[status]?.label || status}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        <Box className={styles.filingList}>
          {(gstLoading || itrLoading) ? Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="rectangular" height={86} sx={{ borderRadius: 2 }} />
          )) : filteredFilings.length > 0 ? filteredFilings.map((filing) => (
            <FilingRow
              key={filing.id}
              filing={filing}
              type={tab === 0 ? 'gst' : 'itr'}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onStatusUpdate={handleQuickFile}
            />
          )) : (
            <Box sx={{ py: 6, textAlign: 'center', color: 'text.secondary' }}>No filings match the current filters.</Box>
          )}
        </Box>
      </Card>

      <Drawer anchor="right" open={Boolean(newDrawerOpen || (tab === 0 ? selectedGST : selectedITR))} onClose={() => {
        if (newDrawerOpen) setNewDrawerOpen(false);
        if (selectedGST) dispatch(setSelectedGST(null));
        if (selectedITR) dispatch(setSelected(null));
      }} PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>{newDrawerOpen ? (isCreatingGST ? 'New GST Return' : 'New ITR Case') : (tab === 0 ? 'GST Filing Details' : 'ITR Filing Details')}</Typography>
          <IconButton size="small" onClick={() => {
            setNewDrawerOpen(false);
            dispatch(setSelectedGST(null));
            dispatch(setSelected(null));
          }}>
            <CloseIcon />
          </IconButton>
        </Box>

        {newDrawerOpen ? (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {isCreatingGST ? (
              <>
                <TextField label="Client Name" value={newForm.client} onChange={(e) => setNewForm((prev) => ({ ...prev, client: e.target.value }))} fullWidth />
                <TextField label="GST Number" value={newForm.gstNumber} onChange={(e) => setNewForm((prev) => ({ ...prev, gstNumber: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Return Type</InputLabel>
                  <Select value={newForm.returnType} label="Return Type" onChange={(e) => setNewForm((prev) => ({ ...prev, returnType: e.target.value }))}>
                    <MenuItem value="GSTR-1">GSTR-1</MenuItem>
                    <MenuItem value="GSTR-3B">GSTR-3B</MenuItem>
                    <MenuItem value="GSTR-4">GSTR-4</MenuItem>
                    <MenuItem value="GSTR-9">GSTR-9</MenuItem>
                  </Select>
                </FormControl>
                <TextField label="Period" value={newForm.period} onChange={(e) => setNewForm((prev) => ({ ...prev, period: e.target.value }))} fullWidth />
                <TextField label="Due Date" type="date" value={newForm.dueDate} onChange={(e) => setNewForm((prev) => ({ ...prev, dueDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField label="Filed Date" type="date" value={newForm.filedDate} onChange={(e) => setNewForm((prev) => ({ ...prev, filedDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select value={newForm.status} label="Status" onChange={(e) => setNewForm((prev) => ({ ...prev, status: e.target.value }))}>
                    {gstStatusOptions.filter((option) => option !== 'all').map((status) => (
                      <MenuItem key={status} value={status}>{statusConfig[status].label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Assignee" value={newForm.assignee} onChange={(e) => setNewForm((prev) => ({ ...prev, assignee: e.target.value }))} fullWidth />
                <TextField label="Tax Amount" type="number" value={newForm.taxAmount} onChange={(e) => setNewForm((prev) => ({ ...prev, taxAmount: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Frequency</InputLabel>
                  <Select value={newForm.frequency} label="Frequency" onChange={(e) => setNewForm((prev) => ({ ...prev, frequency: e.target.value }))}>
                    <MenuItem value="Monthly">Monthly</MenuItem>
                    <MenuItem value="Quarterly">Quarterly</MenuItem>
                    <MenuItem value="Annual">Annual</MenuItem>
                  </Select>
                </FormControl>
                <Button variant="contained" size="large" onClick={handleCreate}>Create GST Return</Button>
              </>
            ) : (
              <>
                <TextField label="Client Name" value={newForm.client} onChange={(e) => setNewForm((prev) => ({ ...prev, client: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>ITR Type</InputLabel>
                  <Select value={newForm.itrType} label="ITR Type" onChange={(e) => setNewForm((prev) => ({ ...prev, itrType: e.target.value }))}>
                    <MenuItem value="ITR-1">ITR-1</MenuItem>
                    <MenuItem value="ITR-3">ITR-3</MenuItem>
                    <MenuItem value="ITR-4">ITR-4</MenuItem>
                  </Select>
                </FormControl>
                <TextField label="Assessment Year" value={newForm.ay} onChange={(e) => setNewForm((prev) => ({ ...prev, ay: e.target.value }))} fullWidth />
                <TextField label="Due Date" type="date" value={newForm.dueDate} onChange={(e) => setNewForm((prev) => ({ ...prev, dueDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField label="Filed Date" type="date" value={newForm.filedDate} onChange={(e) => setNewForm((prev) => ({ ...prev, filedDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select value={newForm.status} label="Status" onChange={(e) => setNewForm((prev) => ({ ...prev, status: e.target.value }))}>
                    {itrStatusOptions.filter((option) => option !== 'all').map((status) => (
                      <MenuItem key={status} value={status}>{statusConfig[status]?.label || status}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Assignee" value={newForm.assignee} onChange={(e) => setNewForm((prev) => ({ ...prev, assignee: e.target.value }))} fullWidth />
                <TextField label="Income" type="number" value={newForm.income} onChange={(e) => setNewForm((prev) => ({ ...prev, income: e.target.value }))} fullWidth />
                <TextField label="Tax Payable" type="number" value={newForm.taxPayable} onChange={(e) => setNewForm((prev) => ({ ...prev, taxPayable: e.target.value }))} fullWidth />
                <TextField label="Refund" type="number" value={newForm.refund} onChange={(e) => setNewForm((prev) => ({ ...prev, refund: e.target.value }))} fullWidth />
                <TextField label="Documents" value={newForm.documents} onChange={(e) => setNewForm((prev) => ({ ...prev, documents: e.target.value }))} helperText="Separate by commas" fullWidth />
                <TextField label="Pending Fees" type="number" value={newForm.pendingFees} onChange={(e) => setNewForm((prev) => ({ ...prev, pendingFees: e.target.value }))} fullWidth />
                <Button variant="contained" size="large" onClick={handleCreate}>Create ITR Case</Button>
              </>
            )}
          </Box>
        ) : editingForm ? (
          <Box sx={{ display: 'grid', gap: 2 }}>
            {selectedGST ? (
              <>
                <TextField label="Client Name" value={editingForm.client} onChange={(e) => setEditingForm((prev) => ({ ...prev, client: e.target.value }))} fullWidth />
                <TextField label="GST Number" value={editingForm.gstNumber} onChange={(e) => setEditingForm((prev) => ({ ...prev, gstNumber: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Return Type</InputLabel>
                  <Select value={editingForm.returnType} label="Return Type" onChange={(e) => setEditingForm((prev) => ({ ...prev, returnType: e.target.value }))}>
                    <MenuItem value="GSTR-1">GSTR-1</MenuItem>
                    <MenuItem value="GSTR-3B">GSTR-3B</MenuItem>
                    <MenuItem value="GSTR-4">GSTR-4</MenuItem>
                    <MenuItem value="GSTR-9">GSTR-9</MenuItem>
                  </Select>
                </FormControl>
                <TextField label="Period" value={editingForm.period} onChange={(e) => setEditingForm((prev) => ({ ...prev, period: e.target.value }))} fullWidth />
                <TextField label="Due Date" type="date" value={editingForm.dueDate} onChange={(e) => setEditingForm((prev) => ({ ...prev, dueDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField label="Filed Date" type="date" value={editingForm.filedDate} onChange={(e) => setEditingForm((prev) => ({ ...prev, filedDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select value={editingForm.status} label="Status" onChange={(e) => setEditingForm((prev) => ({ ...prev, status: e.target.value }))}>
                    {gstStatusOptions.filter((option) => option !== 'all').map((status) => (
                      <MenuItem key={status} value={status}>{statusConfig[status].label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Assignee" value={editingForm.assignee} onChange={(e) => setEditingForm((prev) => ({ ...prev, assignee: e.target.value }))} fullWidth />
                <TextField label="Tax Amount" type="number" value={editingForm.taxAmount} onChange={(e) => setEditingForm((prev) => ({ ...prev, taxAmount: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Frequency</InputLabel>
                  <Select value={editingForm.frequency} label="Frequency" onChange={(e) => setEditingForm((prev) => ({ ...prev, frequency: e.target.value }))}>
                    <MenuItem value="Monthly">Monthly</MenuItem>
                    <MenuItem value="Quarterly">Quarterly</MenuItem>
                    <MenuItem value="Annual">Annual</MenuItem>
                  </Select>
                </FormControl>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button variant="contained" size="large" onClick={handleSaveEdit}>Save Changes</Button>
                  <Button variant="outlined" color="error" size="large" onClick={() => handleDelete(selectedGST.id)}>Delete GST Return</Button>
                </Box>
              </>
            ) : (
              <>
                <TextField label="Client Name" value={editingForm.client} onChange={(e) => setEditingForm((prev) => ({ ...prev, client: e.target.value }))} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>ITR Type</InputLabel>
                  <Select value={editingForm.itrType} label="ITR Type" onChange={(e) => setEditingForm((prev) => ({ ...prev, itrType: e.target.value }))}>
                    <MenuItem value="ITR-1">ITR-1</MenuItem>
                    <MenuItem value="ITR-3">ITR-3</MenuItem>
                    <MenuItem value="ITR-4">ITR-4</MenuItem>
                  </Select>
                </FormControl>
                <TextField label="Assessment Year" value={editingForm.ay} onChange={(e) => setEditingForm((prev) => ({ ...prev, ay: e.target.value }))} fullWidth />
                <TextField label="Due Date" type="date" value={editingForm.dueDate} onChange={(e) => setEditingForm((prev) => ({ ...prev, dueDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <TextField label="Filed Date" type="date" value={editingForm.filedDate} onChange={(e) => setEditingForm((prev) => ({ ...prev, filedDate: e.target.value }))} InputLabelProps={{ shrink: true }} fullWidth />
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select value={editingForm.status} label="Status" onChange={(e) => setEditingForm((prev) => ({ ...prev, status: e.target.value }))}>
                    {itrStatusOptions.filter((option) => option !== 'all').map((status) => (
                      <MenuItem key={status} value={status}>{statusConfig[status]?.label || status}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <TextField label="Assignee" value={editingForm.assignee} onChange={(e) => setEditingForm((prev) => ({ ...prev, assignee: e.target.value }))} fullWidth />
                <TextField label="Income" type="number" value={editingForm.income} onChange={(e) => setEditingForm((prev) => ({ ...prev, income: e.target.value }))} fullWidth />
                <TextField label="Tax Payable" type="number" value={editingForm.taxPayable} onChange={(e) => setEditingForm((prev) => ({ ...prev, taxPayable: e.target.value }))} fullWidth />
                <TextField label="Refund" type="number" value={editingForm.refund} onChange={(e) => setEditingForm((prev) => ({ ...prev, refund: e.target.value }))} fullWidth />
                <TextField label="Documents" value={editingForm.documents} onChange={(e) => setEditingForm((prev) => ({ ...prev, documents: e.target.value }))} helperText="Separate by commas" fullWidth />
                <TextField label="Pending Fees" type="number" value={editingForm.pendingFees} onChange={(e) => setEditingForm((prev) => ({ ...prev, pendingFees: e.target.value }))} fullWidth />
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button variant="contained" size="large" onClick={handleSaveEdit}>Save Changes</Button>
                  <Button variant="outlined" color="error" size="large" onClick={() => handleDelete(selectedITR.id)}>Delete ITR Case</Button>
                </Box>
              </>
            )}
          </Box>
        ) : (
          <Box sx={{ mt: 1 }}>
            {(tab === 0 ? selectedGST : selectedITR) ? (
              <Typography sx={{ color: 'text.secondary' }}>Select a row to edit details or use the create button.</Typography>
            ) : (
              <Typography sx={{ color: 'text.secondary' }}>Select a row to view filing details or use the create button.</Typography>
            )}
          </Box>
        )}
      </Drawer>
    </Box>
  );
};

export default StatusTrackerPage;
