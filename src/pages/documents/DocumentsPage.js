import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, Drawer, FormControl, Grid, IconButton, InputAdornment,
  InputLabel, MenuItem, Select, Skeleton, Stack, TextField, Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useSelector, useDispatch } from 'react-redux';
import { fetchDocuments, addDocument, updateDocument, deleteDocument } from '@/redux/slices/documentSlice';
import { fetchClients } from '@/redux/slices/crmSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { documentsAPI, fileURL } from '@/services/api';
import StatCard from '@/components/common/StatCard';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import PendingIcon from '@mui/icons-material/Pending';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import CloseIcon from '@mui/icons-material/Close';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';

const channelCfg = {
  portal: { label: 'Portal', color: '#6366F1', bg: 'rgba(99,102,241,0.1)' },
  whatsapp: { label: 'WhatsApp', color: '#25D366', bg: 'rgba(37,211,102,0.1)' },
  email: { label: 'Email', color: '#06B6D4', bg: 'rgba(6,182,212,0.1)' },
};

const statusCfg = {
  verified: { label: 'Verified', color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
  pending: { label: 'Pending', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  rejected: { label: 'Rejected', color: '#EF4444', bg: 'rgba(239,68,68,0.1)' },
};

const DOCUMENT_TYPES = ['Photo', 'Aadhaar', 'PAN', 'Form16', 'BankStatement', 'GSTData', 'KYC', 'CapitalGains', 'SalarySlip', 'Invoice', 'PnL', 'BalanceSheet', 'Other'];
const initialDocumentForm = {
  clientId: '', client: '', name: '', type: 'Other', size: '', uploadedBy: 'Client', channel: 'portal', date: new Date().toISOString().slice(0, 10), status: 'pending', filing: '',
};

const idOf = (item) => String(item?._id || item?.id || item || '');
const normalize = (value = '') => String(value || '').toLowerCase();
const clientInitials = (name = '') => name.split(' ').filter(Boolean).map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'CL';
const isImageDoc = (doc) => String(doc.mimeType || '').startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(String(doc.url || doc.originalName || ''));
const displayDate = (doc) => String(doc.date || doc.uploadedAt || doc.createdAt || new Date().toISOString()).slice(0, 10);

const primaryDocMap = [
  ['photo', 'Photo', 'Client Photo'],
  ['aadhaarCard', 'Aadhaar', 'Aadhaar Card'],
  ['panCard', 'PAN', 'PAN Card'],
];

const toClientDocCards = (client) => {
  const cards = [];
  primaryDocMap.forEach(([field, type, label]) => {
    const doc = client?.documents?.[field];
    if (doc?.url || doc?.filePath) {
      cards.push({
        _sourceKey: `client-primary-${idOf(client)}-${field}-${doc.url || doc.filePath}`,
        _clientStored: true,
        clientId: idOf(client),
        client: client.name,
        name: doc.originalName || `${client.name} ${label}`,
        type,
        status: 'verified',
        channel: 'portal',
        url: doc.url,
        filePath: doc.filePath,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        size: doc.sizeBytes ? `${Math.round(doc.sizeBytes / 1024)} KB` : '',
        uploadedAt: doc.uploadedAt,
      });
    }
  });
  (client?.documents?.others || []).forEach((doc) => {
    if (doc?.url || doc?.filePath) {
      cards.push({
        _sourceKey: `client-other-${idOf(client)}-${doc._id || doc.url || doc.filePath}`,
        _clientStored: true,
        clientId: idOf(client),
        client: client.name,
        name: doc.label || doc.originalName || 'Other Document',
        type: 'Other',
        status: 'verified',
        channel: 'portal',
        url: doc.url,
        filePath: doc.filePath,
        originalName: doc.originalName,
        mimeType: doc.mimeType,
        sizeBytes: doc.sizeBytes,
        size: doc.sizeBytes ? `${Math.round(doc.sizeBytes / 1024)} KB` : '',
        uploadedAt: doc.uploadedAt,
      });
    }
  });
  return cards;
};

const mergeClientAndCollectionDocs = (client, documents) => {
  const clientId = idOf(client);
  const merged = [];
  const seen = new Set();
  const add = (doc) => {
    const fileKey = doc.url || doc.filePath || doc.originalName;
    const identityKey = fileKey || doc._id || doc.id || doc._sourceKey || `${doc.clientId || clientId}-${doc.name}-${doc.type}-${doc.date || doc.createdAt || ''}`;
    if (!identityKey || seen.has(String(identityKey))) return;
    seen.add(String(identityKey));
    merged.push(doc);
  };
  toClientDocCards(client).forEach(add);
  documents
    .filter((doc) => idOf(doc.clientId) === clientId || (!doc.clientId && normalize(doc.client) === normalize(client.name)))
    .forEach(add);
  return merged.sort((a, b) => new Date(b.createdAt || b.uploadedAt || b.date || 0) - new Date(a.createdAt || a.uploadedAt || a.date || 0));
};

const DocumentFormDrawer = ({ open, mode, formData, clients, selectedFile, onFileChange, onClose, onChange, onSave, saving }) => {
  const handleClientChange = (clientId) => {
    const client = clients.find((item) => idOf(item) === String(clientId));
    onChange('clientId', clientId);
    onChange('client', client?.name || '');
  };

  return (
    <Drawer anchor="right" open={open} onClose={saving ? undefined : onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 520 }, p: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>{mode === 'new' ? 'Upload Document' : 'Edit Document'}</Typography>
        <IconButton size="small" onClick={onClose} disabled={saving}><CloseIcon /></IconButton>
      </Box>
      <Alert severity="info" sx={{ mb: 2 }}>Select a client to link the uploaded file. Photo, Aadhaar and PAN also update the client KYC status.</Alert>
      <Box sx={{ display: 'grid', gap: 2 }}>
        <FormControl fullWidth size="small">
          <InputLabel>Linked Client</InputLabel>
          <Select value={formData.clientId || ''} label="Linked Client" onChange={(e) => handleClientChange(e.target.value)}>
            <MenuItem value="">Manual / Unassigned</MenuItem>
            {clients.map((client) => <MenuItem key={idOf(client)} value={idOf(client)}>{client.name} {client.lifecycleStage === 'lead' ? '· Lead' : ''}</MenuItem>)}
          </Select>
        </FormControl>
        <TextField label="Client Name" value={formData.client || ''} onChange={(e) => onChange('client', e.target.value)} fullWidth size="small" />
        <TextField label="Document Name" value={formData.name || ''} onChange={(e) => onChange('name', e.target.value)} fullWidth size="small" />
        <FormControl fullWidth size="small">
          <InputLabel>Type</InputLabel>
          <Select value={formData.type || 'Other'} label="Type" onChange={(e) => onChange('type', e.target.value)}>
            {DOCUMENT_TYPES.map((type) => <MenuItem key={type} value={type}>{type}</MenuItem>)}
          </Select>
        </FormControl>
        <Button variant="outlined" component="label" startIcon={<UploadFileIcon />}>
          {mode === 'new' ? 'Attach File' : 'Replace File'}
          <input hidden type="file" onChange={onFileChange} />
        </Button>
        {selectedFile && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Selected: {selectedFile.name}</Typography>}
        {mode === 'edit' && formData.url && <Button href={fileURL(formData.url)} target="_blank" startIcon={<OpenInNewIcon />}>Open current file</Button>}
        <TextField label="Filing" value={formData.filing || ''} onChange={(e) => onChange('filing', e.target.value)} fullWidth size="small" />
        <FormControl fullWidth size="small">
          <InputLabel>Channel</InputLabel>
          <Select value={formData.channel || 'portal'} label="Channel" onChange={(e) => onChange('channel', e.target.value)}>
            <MenuItem value="portal">Portal</MenuItem>
            <MenuItem value="whatsapp">WhatsApp</MenuItem>
            <MenuItem value="email">Email</MenuItem>
          </Select>
        </FormControl>
        <FormControl fullWidth size="small">
          <InputLabel>Status</InputLabel>
          <Select value={formData.status || 'pending'} label="Status" onChange={(e) => onChange('status', e.target.value)}>
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="verified">Verified</MenuItem>
            <MenuItem value="rejected">Rejected</MenuItem>
          </Select>
        </FormControl>
        <Button variant="contained" size="large" onClick={onSave} disabled={saving}>{saving ? 'Saving...' : mode === 'new' ? 'Add Document' : 'Save Changes'}</Button>
      </Box>
    </Drawer>
  );
};

const ClientDocumentDialog = ({ client, docs, open, onClose, onEdit, onDelete, onVerify }) => (
  <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
    <DialogTitle sx={{ pb: 1 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar sx={{ bgcolor: 'primary.main', fontWeight: 800 }}>{clientInitials(client?.name)}</Avatar>
          <Box>
            <Typography sx={{ fontWeight: 900 }}>{client?.name || 'Client'} Documents</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{docs.length} document(s) · {client?.company || client?.businessType || 'Client file'}</Typography>
          </Box>
        </Stack>
        <IconButton onClick={onClose}><CloseIcon /></IconButton>
      </Stack>
    </DialogTitle>
    <DialogContent dividers sx={{ p: 2.5 }}>
      {docs.length === 0 ? <Alert severity="info">No documents uploaded for this client yet.</Alert> : (
        <Grid container spacing={2}>
          {docs.map((doc) => {
            const sc = statusCfg[doc.status] || statusCfg.pending;
            const cc = channelCfg[doc.channel] || channelCfg.portal;
            const canManage = !doc._clientStored && (doc._id || doc.id);
            return (
              <Grid item xs={12} sm={6} md={4} key={doc._id || doc.id || doc._sourceKey}>
                <Card sx={{ height: '100%', p: 1.5, border: '1px solid', borderColor: 'divider' }}>
                  <Box sx={{ height: 150, borderRadius: 2, overflow: 'hidden', bgcolor: 'action.hover', display: 'grid', placeItems: 'center', mb: 1.25 }}>
                    {doc.url && isImageDoc(doc) ? <Box component="img" src={fileURL(doc.url)} alt={doc.name} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <InsertDriveFileIcon sx={{ fontSize: 52, color: 'text.secondary' }} />}
                  </Box>
                  <Typography sx={{ fontWeight: 800, fontSize: 13, lineHeight: 1.35 }} noWrap title={doc.name}>{doc.name || doc.originalName || 'Document'}</Typography>
                  <Typography sx={{ fontSize: 11, color: 'text.secondary', mb: 1 }}>{doc.type || 'Other'} · {displayDate(doc)}</Typography>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                    <Chip label={sc.label} size="small" sx={{ bgcolor: sc.bg, color: sc.color, fontWeight: 700, fontSize: 10 }} />
                    <Chip label={cc.label} size="small" sx={{ bgcolor: cc.bg, color: cc.color, fontWeight: 700, fontSize: 10 }} />
                  </Stack>
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                    {doc.url && <Button size="small" href={fileURL(doc.url)} target="_blank" startIcon={<OpenInNewIcon />}>Open</Button>}
                    {canManage && doc.status === 'pending' && <Button size="small" color="success" onClick={() => onVerify(doc)}>Verify</Button>}
                    {canManage && <Button size="small" variant="outlined" onClick={() => onEdit(doc)}>Edit</Button>}
                    {canManage && <Button size="small" color="error" variant="outlined" onClick={() => onDelete(doc)}>Delete</Button>}
                  </Stack>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </DialogContent>
    <DialogActions sx={{ p: 2 }}><Button onClick={onClose}>Close</Button></DialogActions>
  </Dialog>
);

const DocumentsPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const { documents, loading } = useSelector((s) => s.documents);
  const { clients } = useSelector((s) => s.crm);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('all');
  const [docFormOpen, setDocFormOpen] = useState(false);
  const [docFormMode, setDocFormMode] = useState('new');
  const [docForm, setDocForm] = useState(initialDocumentForm);
  const [activeDocument, setActiveDocument] = useState(null);
  const [activeClient, setActiveClient] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const saveLockRef = useRef(false);

  useEffect(() => {
    dispatch(fetchDocuments());
    dispatch(fetchClients());
  }, [dispatch]);

  const clientCards = useMemo(() => {
    const q = normalize(search);
    return [...(clients || [])]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map((client) => ({ client, docs: mergeClientAndCollectionDocs(client, documents || []) }))
      .filter(({ client, docs }) => {
        const channelMatch = channelFilter === 'all' || docs.some((doc) => doc.channel === channelFilter);
        const searchMatch = !q || normalize([client.name, client.company, client.email, client.phone, client.gstNumber, client.panNumber, client.aadhaarNumber, ...docs.flatMap((doc) => [doc.name, doc.type, doc.filing, doc.originalName])].join(' ')).includes(q);
        return channelMatch && searchMatch;
      });
  }, [clients, documents, search, channelFilter]);

  const allVisibleDocs = useMemo(() => clientCards.flatMap((item) => item.docs), [clientCards]);
  const whatsappDocs = allVisibleDocs.filter((d) => d.channel === 'whatsapp').length;
  const pendingDocs = allVisibleDocs.filter((d) => d.status === 'pending').length;
  const verifiedDocs = allVisibleDocs.filter((d) => d.status === 'verified').length;
  const activeClientDocs = activeClient ? mergeClientAndCollectionDocs(activeClient, documents || []) : [];

  const openDocumentForm = (mode, doc = null, client = null) => {
    setDocFormMode(mode);
    setActiveDocument(doc);
    setDocForm(doc ? { ...initialDocumentForm, ...doc, clientId: idOf(doc.clientId) || idOf(client) } : { ...initialDocumentForm, clientId: idOf(client), client: client?.name || '' });
    setSelectedFile(null);
    setDocFormOpen(true);
  };

  const handleDocFormChange = (field, value) => setDocForm((prev) => ({ ...prev, [field]: value }));
  const refreshDocumentsAndClients = async () => Promise.all([dispatch(fetchDocuments()).unwrap(), dispatch(fetchClients()).unwrap()]);

  const handleSaveDocument = async () => {
    if (saveLockRef.current || saving) return;
    if (!String(docForm.client || '').trim() || !String(docForm.name || '').trim()) {
      dispatch(showSnackbar({ message: 'Please fill client and document name.', severity: 'warning' }));
      return;
    }
    saveLockRef.current = true;
    setSaving(true);
    try {
      const payload = { ...docForm, date: docForm.date || new Date().toISOString().slice(0, 10) };
      if (selectedFile) {
        const formData = new FormData();
        Object.entries(payload).forEach(([key, value]) => { if (value !== undefined && value !== null) formData.append(key, value); });
        formData.append('file', selectedFile);
        if (docFormMode === 'edit' && (activeDocument?._id || activeDocument?.id)) formData.append('replaceDocumentId', activeDocument._id || activeDocument.id);
        await documentsAPI.uploadDocument(formData);
      } else if (docFormMode === 'new') {
        await dispatch(addDocument(payload)).unwrap();
      } else {
        await dispatch(updateDocument({ id: activeDocument?._id || activeDocument?.id, data: payload })).unwrap();
      }
      await refreshDocumentsAndClients();
      dispatch(showSnackbar({ message: docFormMode === 'new' ? 'Document saved and linked.' : 'Document updated successfully.', severity: 'success' }));
      setDocFormOpen(false);
      setActiveDocument(null);
      setDocForm(initialDocumentForm);
      setSelectedFile(null);
    } catch (error) {
      dispatch(showSnackbar({ message: error?.response?.data?.message || error?.message || 'Document save failed.', severity: 'error' }));
    } finally {
      saveLockRef.current = false;
      setSaving(false);
    }
  };

  const handleDeleteDocument = async (doc) => {
    try {
      await dispatch(deleteDocument(doc._id || doc.id)).unwrap();
      await refreshDocumentsAndClients();
      dispatch(showSnackbar({ message: 'Document deleted successfully.', severity: 'warning' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error || 'Document delete failed.', severity: 'error' }));
    }
  };

  const handleVerifyDocument = async (doc) => {
    try {
      await dispatch(updateDocument({ id: doc._id || doc.id, data: { status: 'verified' } })).unwrap();
      await refreshDocumentsAndClients();
      dispatch(showSnackbar({ message: `${doc.name} verified.`, severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error || 'Document verify failed.', severity: 'error' }));
    }
  };

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: "'Fraunces',serif" }}>Client Document Cards</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Documents are grouped under each client name. Click a client card to view photos, PAN, Aadhaar and all uploaded files.</Typography>
        </Box>
        <Button variant="contained" startIcon={<UploadFileIcon />} onClick={() => openDocumentForm('new')}>Add Document</Button>
      </Box>

      <Alert severity="info" sx={{ mb: 3 }}>New clients from Lead Client or Clients pages automatically appear at the top here. Uploaded documents stay linked under that client card.</Alert>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard title="Client Cards" value={clientCards.length} icon={FolderSharedIcon} color="#6366F1" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Verified" value={verifiedDocs} icon={CheckCircleIcon} color="#10B981" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Pending Review" value={pendingDocs} icon={PendingIcon} color="#F59E0B" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Via WhatsApp" value={whatsappDocs} icon={FolderSharedIcon} color="#25D366" loading={loading} /></Grid>
      </Grid>

      <Card sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField placeholder="Search client name, PAN, GSTIN, document..." size="small" value={search} onChange={(e) => setSearch(e.target.value)} sx={{ flex: 1, minWidth: 220 }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.disabled' }} /></InputAdornment> }} />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Channel</InputLabel>
            <Select value={channelFilter} label="Channel" onChange={(e) => setChannelFilter(e.target.value)}>
              <MenuItem value="all">All Channels</MenuItem>
              <MenuItem value="portal">Portal</MenuItem>
              <MenuItem value="whatsapp">WhatsApp</MenuItem>
              <MenuItem value="email">Email</MenuItem>
            </Select>
          </FormControl>
          <Chip label={`${allVisibleDocs.length} documents`} variant="outlined" sx={{ fontWeight: 700 }} />
        </Box>
      </Card>

      {loading ? (
        <Grid container spacing={2}>{Array(6).fill(0).map((_, i) => <Grid item xs={12} sm={6} lg={4} key={i}><Card sx={{ p: 2.5 }}><Skeleton variant="text" height={48} /><Skeleton height={24} /><Skeleton height={24} /></Card></Grid>)}</Grid>
      ) : clientCards.length === 0 ? (
        <Alert severity="info">No client cards found. Add a Lead Client or Client first.</Alert>
      ) : (
        <Grid container spacing={2}>
          {clientCards.map(({ client, docs }) => {
            const latest = docs[0];
            const completed = ['photo', 'aadhaarCard', 'panCard'].filter((field) => client.documents?.[field]?.url).length;
            return (
              <Grid item xs={12} sm={6} lg={4} key={idOf(client)}>
                <Card onClick={() => setActiveClient(client)} sx={{ p: 2.5, cursor: 'pointer', transition: 'all 0.25s ease', '&:hover': { transform: 'translateY(-3px)', boxShadow: theme.shadows[6] }, border: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}` }}>
                  <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                    <Avatar sx={{ width: 46, height: 46, bgcolor: '#6366F1', fontWeight: 800 }}>{clientInitials(client.name)}</Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontWeight: 900 }} noWrap>{client.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary' }} noWrap>{client.company || client.businessType || '—'}</Typography>
                    </Box>
                    <Chip label={client.lifecycleStage === 'lead' ? 'Lead' : 'Client'} size="small" color={client.lifecycleStage === 'lead' ? 'warning' : 'success'} />
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ mb: 1.5 }} flexWrap="wrap" useFlexGap>
                    <Chip size="small" label={`${docs.length} document(s)`} color="primary" variant="outlined" />
                    <Chip size="small" label={`KYC ${completed}/3`} color={completed === 3 ? 'success' : completed ? 'info' : 'warning'} variant="outlined" />
                  </Stack>
                  <Typography sx={{ fontSize: 12, color: 'text.secondary', minHeight: 36 }}>{latest ? `Latest: ${latest.name || latest.originalName} · ${displayDate(latest)}` : 'No document uploaded yet. Click to open client document folder.'}</Typography>
                  <Divider sx={{ my: 1.5 }} />
                  <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Click card to view images</Typography>
                    <Button size="small" onClick={(event) => { event.stopPropagation(); openDocumentForm('new', null, client); }}>Add File</Button>
                  </Stack>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      <ClientDocumentDialog
        open={Boolean(activeClient)}
        client={activeClient}
        docs={activeClientDocs}
        onClose={() => setActiveClient(null)}
        onEdit={(doc) => openDocumentForm('edit', doc, activeClient)}
        onDelete={handleDeleteDocument}
        onVerify={handleVerifyDocument}
      />

      <DocumentFormDrawer
        open={docFormOpen}
        mode={docFormMode}
        formData={docForm}
        clients={clients || []}
        selectedFile={selectedFile}
        onFileChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        onClose={() => setDocFormOpen(false)}
        onChange={handleDocFormChange}
        onSave={handleSaveDocument}
        saving={saving}
      />
    </Box>
  );
};

export default DocumentsPage;
