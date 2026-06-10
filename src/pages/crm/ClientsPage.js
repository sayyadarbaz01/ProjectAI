import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, Drawer, FormControl, Grid, IconButton, InputLabel, LinearProgress,
  MenuItem, Select, Stack, Tab, Tabs, TextField, Tooltip, Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import {
  addClient,
  deleteClient,
  fetchClients,
  setSelectedClient,
  updateClient,
} from '@/redux/slices/crmSlice';
import { fetchGSTFilings } from '@/redux/slices/gstSlice';
import { fetchITRFilings } from '@/redux/slices/itrSlice';
import { fetchInvoices } from '@/redux/slices/paymentSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { documentsAPI, fileURL } from '@/services/api';

import AddIcon from '@mui/icons-material/Add';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BadgeIcon from '@mui/icons-material/Badge';
import BusinessIcon from '@mui/icons-material/Business';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import DeleteIcon from '@mui/icons-material/Delete';
import DescriptionIcon from '@mui/icons-material/Description';
import EditIcon from '@mui/icons-material/Edit';
import EmailIcon from '@mui/icons-material/Email';
import FolderIcon from '@mui/icons-material/Folder';
import ImageIcon from '@mui/icons-material/Image';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import PaymentsIcon from '@mui/icons-material/Payments';
import PeopleIcon from '@mui/icons-material/People';
import PhoneIcon from '@mui/icons-material/Phone';
import ReceiptIcon from '@mui/icons-material/Receipt';
import SearchIcon from '@mui/icons-material/Search';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

const BUSINESS_TYPES = ['Individual', 'Business', 'Company', 'Proprietorship', 'Partnership', 'Pvt Ltd', 'LLP', 'Other'];
const SERVICE_OPTIONS = ['GST Filing', 'ITR Filing', 'Company Registration', 'TDS Return', 'Bookkeeping', 'Audit', 'Consultation'];
const GST_RETURN_TYPES = ['GSTR-1', 'GSTR-3B', 'CMP-08', 'GSTR-9'];
const ITR_TYPES = ['ITR-1', 'ITR-2', 'ITR-3', 'ITR-4', 'ITR-5', 'ITR-6'];

const initialForm = {
  name: '', company: '', email: '', phone: '', status: 'active',
  gstNumber: '', aadhaarNumber: '', panNumber: '', assignee: '', businessType: 'Individual',
  services: [], totalRevenue: '', pendingFees: '', lastFiled: '', nextDue: '',
  photoFile: null, aadhaarCardFile: null, panCardFile: null, otherDocumentFiles: [],
  autoCreateGST: false, gstReturnType: 'GSTR-3B', gstPeriod: 'April 2026', gstDueDate: '', gstStatus: 'pending',
  autoCreateITR: false, itrAssessmentYear: 'AY 2026-27', itrType: 'ITR-3', itrDueDate: '', itrStatus: 'docs_pending',
  autoCreateServiceTasks: true,
  companyRegistrationType: 'Private Limited Registration', companyRegistrationDueDate: '', companyRegistrationFee: '',
  tdsReturnType: 'Form 24Q/26Q', tdsPeriod: 'Q1 FY 2026-27', tdsDueDate: '', tdsFee: '',
  bookkeepingFrequency: 'Monthly Bookkeeping', bookkeepingPeriod: 'Current Month', bookkeepingDueDate: '', bookkeepingFee: '',
  auditType: 'Tax Audit', auditPeriod: 'FY 2025-26', auditDueDate: '', auditFee: '',
  consultationTopic: 'Tax Consultation', consultationDate: '', consultationFee: '', consultationNotes: '',
  existingDocuments: null,
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const dateOnly = (value) => (value ? String(value).slice(0, 10) : '');
const idOf = (item) => String(item?._id || item?.id || '');
const normalize = (value = '') => String(value || '').toLowerCase();
const initials = (name = '') => name.split(' ').filter(Boolean).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'CL';

const docLabel = {
  photo: 'Client Photo',
  aadhaarCard: 'Aadhaar Card',
  panCard: 'PAN Card',
};

const statusColor = (status) => {
  if (status === 'completed' || status === 'active' || status === 'filed' || status === 'paid') return 'success';
  if (status === 'partial' || status === 'processing') return 'info';
  if (status === 'overdue' || status === 'inactive' || status === 'rejected') return 'error';
  return 'warning';
};

const getDoc = (client, key) => client?.documents?.[key] || {};
const hasDoc = (client, key) => Boolean(getDoc(client, key)?.url || getDoc(client, key)?.filePath);

const StatCard = ({ title, value, icon, color, subtitle }) => (
  <Card sx={{ p: 2.25, border: '1px solid', borderColor: 'divider', height: '100%' }}>
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box sx={{ width: 42, height: 42, borderRadius: 3, display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.12), color }}>
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontSize: 12, color: 'text.secondary', fontWeight: 700 }}>{title}</Typography>
        <Typography sx={{ fontSize: 22, fontWeight: 900 }}>{value}</Typography>
        {subtitle && <Typography sx={{ fontSize: 11, color: 'text.disabled' }}>{subtitle}</Typography>}
      </Box>
    </Stack>
  </Card>
);

const FilePicker = ({ label, value, existing, onChange, accept = 'image/*,application/pdf' }) => (
  <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: 2, p: 1.5 }}>
    <Stack spacing={1}>
      <Typography sx={{ fontSize: 12, fontWeight: 800 }}>{label}</Typography>
      {existing?.url && (
        <Button size="small" variant="text" startIcon={<OpenInNewIcon />} href={fileURL(existing.url)} target="_blank" rel="noreferrer" sx={{ justifyContent: 'flex-start' }}>
          View current: {existing.originalName || label}
        </Button>
      )}
      {value && <Chip size="small" color="info" label={`Selected: ${value.name}`} />}
      <Button component="label" variant="outlined" size="small" startIcon={<ImageIcon />}>
        {existing?.url ? 'Replace File' : 'Upload File'}
        <input hidden type="file" accept={accept} onChange={(event) => onChange(event.target.files?.[0] || null)} />
      </Button>
    </Stack>
  </Box>
);

const ClientCard = ({ client, onOpen, onEdit, onDelete, onConvert, isLeadPage }) => {
  const completedDocs = ['photo', 'aadhaarCard', 'panCard'].filter((key) => hasDoc(client, key)).length;
  return (
    <Card onClick={() => onOpen(client)} sx={{ p: 2.25, cursor: 'pointer', border: '1px solid', borderColor: 'divider', height: '100%', transition: '0.2s', '&:hover': { transform: 'translateY(-3px)', boxShadow: 8 } }}>
      <Stack direction="row" spacing={1.5} alignItems="flex-start">
        <Avatar src={fileURL(getDoc(client, 'photo')?.url)} sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>{initials(client.name)}</Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" justifyContent="space-between" gap={1}>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 900, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{client.name}</Typography>
              <Typography sx={{ fontSize: 12, color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{client.company || '—'}</Typography>
            </Box>
            <Chip label={client.status || 'active'} color={statusColor(client.status)} size="small" sx={{ textTransform: 'capitalize' }} />
          </Stack>

          <Stack spacing={0.75} sx={{ mt: 1.5 }}>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}><EmailIcon sx={{ fontSize: 13, mr: 0.5, verticalAlign: 'middle' }} />{client.email}</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary' }}><PhoneIcon sx={{ fontSize: 13, mr: 0.5, verticalAlign: 'middle' }} />{client.phone}</Typography>
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {(client.services || []).slice(0, 3).map((service) => <Chip key={service} label={service} size="small" />)}
              {(client.services || []).length > 3 && <Chip label={`+${client.services.length - 3}`} size="small" />}
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip size="small" color={statusColor(client.documentStatus)} label={`Docs ${completedDocs}/3 · ${client.documentStatus || 'pending'}`} />
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{money(client.pendingFees)} pending</Typography>
            </Stack>
          </Stack>
        </Box>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ mt: 2 }} onClick={(event) => event.stopPropagation()}>
        {isLeadPage && <Button size="small" fullWidth color="success" variant="outlined" startIcon={<CheckCircleIcon />} onClick={() => onConvert(client)}>Move to Clients</Button>}
        <Button size="small" fullWidth variant="outlined" startIcon={<EditIcon />} onClick={() => onEdit(client)}>Edit</Button>
        <Button size="small" fullWidth color="error" variant="outlined" startIcon={<DeleteIcon />} onClick={() => onDelete(client)}>Delete</Button>
      </Stack>
    </Card>
  );
};

const ClientFormDrawer = ({ open, mode, formData, onChange, onClose, onSubmit, saving }) => {
  const services = Array.isArray(formData.services) ? formData.services : [];
  const existing = formData.existingDocuments || {};
  const toggleService = (service) => {
    onChange('services', services.includes(service) ? services.filter((item) => item !== service) : [...services, service]);
  };

  return (
    <Drawer anchor="right" open={open} onClose={saving ? undefined : onClose} PaperProps={{ sx: { width: { xs: '100%', md: 720 } } }}>
      <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 900 }}>{mode === 'add' ? (formData.lifecycleStage === 'lead' ? 'Add Lead Client' : 'Add Client') : (formData.lifecycleStage === 'lead' ? 'Edit Lead Client' : 'Edit Client')}</Typography>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Create, update, upload KYC documents and generate automation records.</Typography>
          </Box>
          <IconButton onClick={onClose} disabled={saving}><CloseIcon /></IconButton>
        </Stack>
      </Box>
      {saving && <LinearProgress />}

      <Box sx={{ p: 3, display: 'grid', gap: 2.5, pb: 10 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Contact Information</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}><TextField label="Client Name *" value={formData.name || ''} onChange={(e) => onChange('name', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Company Name *" value={formData.company || ''} onChange={(e) => onChange('company', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Email *" type="email" value={formData.email || ''} onChange={(e) => onChange('email', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Phone *" value={formData.phone || ''} onChange={(e) => onChange('phone', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Assignee *" value={formData.assignee || ''} onChange={(e) => onChange('assignee', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>Status</InputLabel><Select value={formData.status || 'active'} label="Status" onChange={(e) => onChange('status', e.target.value)}><MenuItem value="active">Active</MenuItem><MenuItem value="inactive">Inactive</MenuItem></Select></FormControl></Grid>
          <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>Business Type</InputLabel><Select value={formData.businessType || 'Individual'} label="Business Type" onChange={(e) => onChange('businessType', e.target.value)}>{BUSINESS_TYPES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid>
        </Grid>

        <Typography sx={{ fontSize: 12, fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Tax Details</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><TextField label="GSTIN" value={formData.gstNumber || ''} onChange={(e) => onChange('gstNumber', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={4}><TextField label="PAN" value={formData.panNumber || ''} onChange={(e) => onChange('panNumber', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={4}><TextField label="Aadhaar" value={formData.aadhaarNumber || ''} onChange={(e) => onChange('aadhaarNumber', e.target.value)} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Total Revenue" type="number" value={formData.totalRevenue ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => onChange('totalRevenue', e.target.value)} placeholder="0" fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Pending Fees" type="number" value={formData.pendingFees ?? ''} onFocus={(e) => e.target.select()} onChange={(e) => onChange('pendingFees', e.target.value)} placeholder="0" fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Last Filed" type="date" value={dateOnly(formData.lastFiled)} onChange={(e) => onChange('lastFiled', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid>
          <Grid item xs={12} md={6}><TextField label="Next Due" type="date" value={dateOnly(formData.nextDue)} onChange={(e) => onChange('nextDue', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid>
        </Grid>

        <Typography sx={{ fontSize: 12, fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Client Documents</Typography>
        <Alert severity="info">Existing photo/Aadhaar/PAN stay linked during edit. They are replaced only when you upload a new file.</Alert>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><FilePicker label="Client Photo" value={formData.photoFile} existing={existing.photo} onChange={(file) => onChange('photoFile', file)} /></Grid>
          <Grid item xs={12} md={4}><FilePicker label="Aadhaar Card" value={formData.aadhaarCardFile} existing={existing.aadhaarCard} onChange={(file) => onChange('aadhaarCardFile', file)} /></Grid>
          <Grid item xs={12} md={4}><FilePicker label="PAN Card" value={formData.panCardFile} existing={existing.panCard} onChange={(file) => onChange('panCardFile', file)} /></Grid>
          <Grid item xs={12}>
            <Button component="label" variant="outlined" startIcon={<FolderIcon />}>
              Upload Other Client Documents
              <input hidden multiple type="file" onChange={(event) => onChange('otherDocumentFiles', Array.from(event.target.files || []))} />
            </Button>
            {formData.otherDocumentFiles?.length > 0 && <Typography sx={{ fontSize: 12, color: 'text.secondary', mt: 1 }}>{formData.otherDocumentFiles.length} additional document(s) selected</Typography>}
          </Grid>
        </Grid>

        <Typography sx={{ fontSize: 12, fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Services</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {SERVICE_OPTIONS.map((service) => <Chip key={service} label={service} clickable color={services.includes(service) ? 'primary' : 'default'} variant={services.includes(service) ? 'filled' : 'outlined'} onClick={() => toggleService(service)} />)}
        </Stack>

        <Typography sx={{ fontSize: 12, fontWeight: 900, color: 'primary.main', textTransform: 'uppercase' }}>Automation Test Setup</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}><Chip clickable color={formData.autoCreateGST ? 'primary' : 'default'} label="Create GST filing" onClick={() => onChange('autoCreateGST', !formData.autoCreateGST)} /></Grid>
          {formData.autoCreateGST && <>
            <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>GST Return</InputLabel><Select value={formData.gstReturnType || 'GSTR-3B'} label="GST Return" onChange={(e) => onChange('gstReturnType', e.target.value)}>{GST_RETURN_TYPES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid>
            <Grid item xs={12} md={3}><TextField label="Period" value={formData.gstPeriod || ''} onChange={(e) => onChange('gstPeriod', e.target.value)} fullWidth size="small" /></Grid>
            <Grid item xs={12} md={3}><TextField label="Due Date" type="date" value={dateOnly(formData.gstDueDate)} onChange={(e) => onChange('gstDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid>
            <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>Status</InputLabel><Select value={formData.gstStatus || 'pending'} label="Status" onChange={(e) => onChange('gstStatus', e.target.value)}><MenuItem value="pending">Pending</MenuItem><MenuItem value="processing">Processing</MenuItem><MenuItem value="filed">Filed</MenuItem><MenuItem value="overdue">Overdue</MenuItem></Select></FormControl></Grid>
          </>}
          <Grid item xs={12}><Chip clickable color={formData.autoCreateITR ? 'primary' : 'default'} label="Create ITR filing" onClick={() => onChange('autoCreateITR', !formData.autoCreateITR)} /></Grid>
          {formData.autoCreateITR && <>
            <Grid item xs={12} md={3}><TextField label="Assessment Year" value={formData.itrAssessmentYear || ''} onChange={(e) => onChange('itrAssessmentYear', e.target.value)} fullWidth size="small" /></Grid>
            <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>ITR Type</InputLabel><Select value={formData.itrType || 'ITR-3'} label="ITR Type" onChange={(e) => onChange('itrType', e.target.value)}>{ITR_TYPES.map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid>
            <Grid item xs={12} md={3}><TextField label="Due Date" type="date" value={dateOnly(formData.itrDueDate)} onChange={(e) => onChange('itrDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid>
            <Grid item xs={12} md={3}><FormControl fullWidth size="small"><InputLabel>Status</InputLabel><Select value={formData.itrStatus || 'docs_pending'} label="Status" onChange={(e) => onChange('itrStatus', e.target.value)}><MenuItem value="docs_pending">Documents Pending</MenuItem><MenuItem value="pending">Pending</MenuItem><MenuItem value="processing">Processing</MenuItem><MenuItem value="filed">Filed</MenuItem><MenuItem value="overdue">Overdue</MenuItem></Select></FormControl></Grid>
          </>}
        </Grid>

        {['Company Registration', 'TDS Return', 'Bookkeeping', 'Audit', 'Consultation'].some((service) => services.includes(service)) && <>
          <Divider />
          <Stack direction="row" alignItems="center" spacing={1}><Chip clickable color={formData.autoCreateServiceTasks ? 'primary' : 'default'} label="Create service tasks" onClick={() => onChange('autoCreateServiceTasks', !formData.autoCreateServiceTasks)} /><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Department cards and compliance calendar use these service tasks.</Typography></Stack>
          <Grid container spacing={2}>
            {services.includes('Company Registration') && <><Grid item xs={12} md={4}><FormControl fullWidth size="small"><InputLabel>Registration Type</InputLabel><Select value={formData.companyRegistrationType || 'Private Limited Registration'} label="Registration Type" onChange={(e) => onChange('companyRegistrationType', e.target.value)}>{['Private Limited Registration', 'LLP Registration', 'OPC Registration', 'Partnership Firm', 'GST + Company Bundle'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid><Grid item xs={12} md={4}><TextField label="Company Reg Due" type="date" value={dateOnly(formData.companyRegistrationDueDate)} onChange={(e) => onChange('companyRegistrationDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid><Grid item xs={12} md={4}><TextField label="Company Reg Fee" type="number" value={formData.companyRegistrationFee || ''} onChange={(e) => onChange('companyRegistrationFee', e.target.value)} fullWidth size="small" /></Grid></>}
            {services.includes('TDS Return') && <><Grid item xs={12} md={4}><FormControl fullWidth size="small"><InputLabel>TDS Return</InputLabel><Select value={formData.tdsReturnType || 'Form 24Q/26Q'} label="TDS Return" onChange={(e) => onChange('tdsReturnType', e.target.value)}>{['Form 24Q/26Q', 'Form 27Q', 'Form 27EQ'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid><Grid item xs={12} md={4}><TextField label="TDS Period" value={formData.tdsPeriod || ''} onChange={(e) => onChange('tdsPeriod', e.target.value)} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="TDS Due" type="date" value={dateOnly(formData.tdsDueDate)} onChange={(e) => onChange('tdsDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="TDS Fee" type="number" value={formData.tdsFee || ''} onChange={(e) => onChange('tdsFee', e.target.value)} fullWidth size="small" /></Grid></>}
            {services.includes('Bookkeeping') && <><Grid item xs={12} md={4}><FormControl fullWidth size="small"><InputLabel>Bookkeeping</InputLabel><Select value={formData.bookkeepingFrequency || 'Monthly Bookkeeping'} label="Bookkeeping" onChange={(e) => onChange('bookkeepingFrequency', e.target.value)}>{['Monthly Bookkeeping', 'Quarterly Bookkeeping', 'Annual Bookkeeping'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid><Grid item xs={12} md={4}><TextField label="Bookkeeping Period" value={formData.bookkeepingPeriod || ''} onChange={(e) => onChange('bookkeepingPeriod', e.target.value)} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="Due" type="date" value={dateOnly(formData.bookkeepingDueDate)} onChange={(e) => onChange('bookkeepingDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="Fee" type="number" value={formData.bookkeepingFee || ''} onChange={(e) => onChange('bookkeepingFee', e.target.value)} fullWidth size="small" /></Grid></>}
            {services.includes('Audit') && <><Grid item xs={12} md={4}><FormControl fullWidth size="small"><InputLabel>Audit Type</InputLabel><Select value={formData.auditType || 'Tax Audit'} label="Audit Type" onChange={(e) => onChange('auditType', e.target.value)}>{['Tax Audit', 'Statutory Audit', 'Internal Audit', 'GST Audit'].map((item) => <MenuItem key={item} value={item}>{item}</MenuItem>)}</Select></FormControl></Grid><Grid item xs={12} md={4}><TextField label="Audit Period" value={formData.auditPeriod || ''} onChange={(e) => onChange('auditPeriod', e.target.value)} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="Due" type="date" value={dateOnly(formData.auditDueDate)} onChange={(e) => onChange('auditDueDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid><Grid item xs={12} md={2}><TextField label="Fee" type="number" value={formData.auditFee || ''} onChange={(e) => onChange('auditFee', e.target.value)} fullWidth size="small" /></Grid></>}
            {services.includes('Consultation') && <><Grid item xs={12} md={4}><TextField label="Consultation Topic" value={formData.consultationTopic || ''} onChange={(e) => onChange('consultationTopic', e.target.value)} fullWidth size="small" /></Grid><Grid item xs={12} md={4}><TextField label="Consultation Date" type="date" value={dateOnly(formData.consultationDate)} onChange={(e) => onChange('consultationDate', e.target.value)} InputLabelProps={{ shrink: true }} fullWidth size="small" /></Grid><Grid item xs={12} md={4}><TextField label="Consultation Fee" type="number" value={formData.consultationFee || ''} onChange={(e) => onChange('consultationFee', e.target.value)} fullWidth size="small" /></Grid><Grid item xs={12}><TextField label="Consultation Notes" value={formData.consultationNotes || ''} onChange={(e) => onChange('consultationNotes', e.target.value)} fullWidth multiline minRows={2} size="small" /></Grid></>}
          </Grid>
        </>}
      </Box>

      <Box sx={{ position: 'sticky', bottom: 0, p: 2.5, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" fullWidth onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="contained" fullWidth onClick={onSubmit} disabled={saving}>{mode === 'add' ? 'Create Client' : 'Save Changes'}</Button>
        </Stack>
      </Box>
    </Drawer>
  );
};

const ClientDetailDrawer = ({ client, onClose, onEdit, onDelete, gstFilings, itrFilings, invoices }) => {
  const [tab, setTab] = useState(0);
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(false);

  useEffect(() => {
    if (!client?._id) return;
    setDocsLoading(true);
    documentsAPI.getAll({ clientId: client._id }).then(setDocuments).catch(() => setDocuments([])).finally(() => setDocsLoading(false));
  }, [client?._id]);

  if (!client) return null;
  const clientId = idOf(client);
  const clientGST = gstFilings.filter((item) => idOf(item.clientId) === clientId || item.client === client.name);
  const clientITR = itrFilings.filter((item) => idOf(item.clientId) === clientId || item.client === client.name);
  const clientInvoices = invoices.filter((item) => idOf(item.clientId) === clientId || item.client === client.name);
  const primaryDocs = ['photo', 'aadhaarCard', 'panCard'];

  return (
    <Drawer anchor="right" open={Boolean(client)} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', md: 720 } } }}>
      <Box sx={{ p: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ minWidth: 0 }}>
            <Avatar src={fileURL(getDoc(client, 'photo')?.url)} sx={{ width: 56, height: 56, bgcolor: 'primary.main' }}>{initials(client.name)}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 900 }}>{client.name}</Typography>
              <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{client.company || '—'} · {client.businessType || '—'}</Typography>
              <Stack direction="row" spacing={0.75} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap>
                <Chip size="small" color={statusColor(client.status)} label={client.status || 'active'} />
                <Chip size="small" color={statusColor(client.documentStatus)} label={`Documents ${client.documentStatus || 'pending'}`} />
              </Stack>
            </Box>
          </Stack>
          <Stack direction="row" spacing={1}>
            <Tooltip title="Edit client"><IconButton onClick={() => onEdit(client)}><EditIcon /></IconButton></Tooltip>
            <Tooltip title="Delete client"><IconButton color="error" onClick={() => onDelete(client)}><DeleteIcon /></IconButton></Tooltip>
            <IconButton onClick={onClose}><CloseIcon /></IconButton>
          </Stack>
        </Stack>
      </Box>

      <Tabs value={tab} onChange={(_, value) => setTab(value)} variant="scrollable" scrollButtons="auto" sx={{ px: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tab label="Profile" />
        <Tab label={`Documents (${documents.length + primaryDocs.filter((key) => hasDoc(client, key)).length})`} />
        <Tab label={`GST (${clientGST.length})`} />
        <Tab label={`ITR (${clientITR.length})`} />
        <Tab label={`Invoices (${clientInvoices.length})`} />
        <Tab label="Departments" />
      </Tabs>

      <Box sx={{ p: 3 }}>
        {tab === 0 && <Grid container spacing={2}>
          {[['Email', client.email, EmailIcon], ['Phone', client.phone, PhoneIcon], ['GST Number', client.gstNumber || '—', ReceiptIcon], ['PAN Number', client.panNumber || '—', BadgeIcon], ['Assignee', client.assignee || '—', PeopleIcon], ['Pending Fees', money(client.pendingFees), PaymentsIcon]].map(([label, value, Icon]) => <Grid item xs={12} md={6} key={label}><Card sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" spacing={1.25} alignItems="center"><Icon sx={{ color: 'primary.main' }} /><Box><Typography sx={{ fontSize: 12, color: 'text.secondary', fontWeight: 700 }}>{label}</Typography><Typography sx={{ fontWeight: 800 }}>{value}</Typography></Box></Stack></Card></Grid>)}
        </Grid>}

        {tab === 1 && <Stack spacing={1.5}>
          {docsLoading && <LinearProgress />}
          {primaryDocs.map((key) => {
            const doc = getDoc(client, key);
            return <Card key={key} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography sx={{ fontWeight: 800 }}>{docLabel[key]}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{doc.originalName || (hasDoc(client, key) ? 'Uploaded' : 'Missing')}</Typography></Box>{hasDoc(client, key) ? <Button size="small" href={fileURL(doc.url)} target="_blank" startIcon={<OpenInNewIcon />}>Open</Button> : <Chip label="Pending" color="warning" size="small" />}</Stack></Card>;
          })}
          {documents.map((doc) => <Card key={doc._id} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography sx={{ fontWeight: 800 }}>{doc.name}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{doc.type} · {doc.status}</Typography></Box>{doc.url && <Button size="small" href={fileURL(doc.url)} target="_blank" startIcon={<OpenInNewIcon />}>Open</Button>}</Stack></Card>)}
        </Stack>}

        {tab === 2 && <RecordList records={clientGST} empty="No GST records" title={(record) => `${record.returnType} · ${record.period}`} subtitle={(record) => `Due: ${dateOnly(record.dueDate)} · ${record.status}`} />}
        {tab === 3 && <RecordList records={clientITR} empty="No ITR records" title={(record) => `${record.itrType} · ${record.ay}`} subtitle={(record) => `Due: ${dateOnly(record.dueDate)} · ${record.status} · Docs: ${record.documentsReceived ? 'Received' : 'Pending'}`} />}
        {tab === 4 && <RecordList records={clientInvoices} empty="No invoices" title={(record) => `${record.invoiceNumber || 'Invoice'} · ${money(record.total || record.amount)}`} subtitle={(record) => `Due: ${dateOnly(record.dueDate)} · ${record.status}`} />}
        {tab === 5 && <Grid container spacing={2}>{SERVICE_OPTIONS.map((service) => <Grid item xs={12} md={6} key={service}><Card sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography sx={{ fontWeight: 800 }}>{service}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{client.services?.includes(service) ? 'Enabled for this client' : 'Not selected'}</Typography></Box><Chip size="small" color={client.services?.includes(service) ? 'success' : 'default'} label={client.services?.includes(service) ? 'Active' : 'Off'} /></Stack></Card></Grid>)}</Grid>}
      </Box>
    </Drawer>
  );
};

const RecordList = ({ records, empty, title, subtitle }) => {
  if (!records.length) return <Alert severity="info">{empty}</Alert>;
  return <Stack spacing={1.25}>{records.map((record) => <Card key={record._id || record.id} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}><Stack direction="row" justifyContent="space-between" alignItems="center"><Box><Typography sx={{ fontWeight: 800 }}>{title(record)}</Typography><Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{subtitle(record)}</Typography></Box><Chip label={record.status || 'pending'} color={statusColor(record.status)} size="small" /></Stack></Card>)}</Stack>;
};

const DeleteDialog = ({ client, onClose, onConfirm, deleting }) => (
  <Dialog open={Boolean(client)} onClose={deleting ? undefined : onClose} maxWidth="xs" fullWidth>
    <DialogTitle sx={{ fontWeight: 900 }}>Delete Client?</DialogTitle>
    <DialogContent><Typography>Delete <strong>{client?.name}</strong> and all linked GST, ITR, documents, invoices, reminders, logs, and service tasks?</Typography></DialogContent>
    <DialogActions sx={{ p: 2 }}>
      <Button onClick={onClose} disabled={deleting}>Cancel</Button>
      <Button color="error" variant="contained" onClick={onConfirm} disabled={deleting}>Delete</Button>
    </DialogActions>
  </Dialog>
);

const buildFormFromClient = (client) => ({
  ...initialForm,
  name: client.name || '', company: client.company || '', email: client.email || '', phone: client.phone || '',
  status: client.status || 'active', gstNumber: client.gstNumber || client.gstin || '', aadhaarNumber: client.aadhaarNumber || '', panNumber: client.panNumber || '',
  assignee: client.assignee || '', businessType: client.businessType || client.clientType || 'Individual',
  services: Array.isArray(client.services) ? client.services : [],
  totalRevenue: client.totalRevenue == null ? '' : String(client.totalRevenue), pendingFees: client.pendingFees == null ? '' : String(client.pendingFees),
  lastFiled: dateOnly(client.lastFiled), nextDue: dateOnly(client.nextDue),
  companyRegistrationType: client.serviceProfile?.companyRegistrationType || initialForm.companyRegistrationType,
  tdsReturnType: client.serviceProfile?.tdsReturnType || initialForm.tdsReturnType,
  bookkeepingFrequency: client.serviceProfile?.bookkeepingFrequency || initialForm.bookkeepingFrequency,
  auditType: client.serviceProfile?.auditType || initialForm.auditType,
  consultationTopic: client.serviceProfile?.consultationTopic || initialForm.consultationTopic,
  existingDocuments: client.documents || null,
});

const ClientsPage = ({ lifecycleStage = 'client' }) => {
  const dispatch = useDispatch();
  const { id: routeClientId } = useParams();
  const theme = useTheme();
  const { clients, loading, selectedClient } = useSelector((state) => state.crm);
  const { filings: gstFilings } = useSelector((state) => state.gst);
  const { filings: itrFilings } = useSelector((state) => state.itr);
  const { invoices } = useSelector((state) => state.payments);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [docFilter, setDocFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [editingClientId, setEditingClientId] = useState(null);

  const isLeadPage = lifecycleStage === 'lead';

  const refreshAll = useCallback(async () => {
    await Promise.all([
      dispatch(fetchClients({ stage: lifecycleStage })).unwrap(),
      dispatch(fetchGSTFilings()).unwrap(),
      dispatch(fetchITRFilings()).unwrap(),
      dispatch(fetchInvoices()).unwrap(),
    ]);
  }, [dispatch, lifecycleStage]);

  useEffect(() => { refreshAll().catch(() => null); }, [refreshAll]);

  useEffect(() => {
    if (!routeClientId || !clients.length) return;
    const routeClient = clients.find((client) => idOf(client) === String(routeClientId));
    if (routeClient) dispatch(setSelectedClient(routeClient));
  }, [clients, dispatch, routeClientId]);

  const filteredClients = useMemo(() => {
    const q = normalize(query);
    return clients.filter((client) => {
      const textMatch = !q || [client.name, client.company, client.email, client.phone, client.gstNumber, client.panNumber].some((value) => normalize(value).includes(q));
      const statusMatch = statusFilter === 'all' || client.status === statusFilter;
      const docMatch = docFilter === 'all' || client.documentStatus === docFilter;
      return textMatch && statusMatch && docMatch;
    });
  }, [clients, query, statusFilter, docFilter]);

  const stats = useMemo(() => ({
    total: clients.length,
    active: clients.filter((client) => client.status === 'active').length,
    completedDocs: clients.filter((client) => client.documentStatus === 'completed').length,
    pendingDocs: clients.filter((client) => client.documentStatus !== 'completed').length,
    revenue: clients.reduce((sum, client) => sum + Number(client.totalRevenue || 0), 0),
    pendingFees: clients.reduce((sum, client) => sum + Number(client.pendingFees || 0), 0),
  }), [clients]);

  const openAdd = () => { setFormMode('add'); setEditingClientId(null); setFormData({ ...initialForm, lifecycleStage }); setFormOpen(true); };
  const openEdit = (client) => {
    // Keep selectedClient for the update ID, but hide the detail drawer while
    // the edit drawer is open. This prevents the details drawer from sitting
    // above the form and making the fields look non-editable.
    setFormMode('edit');
    setFormData(buildFormFromClient(client));
    setEditingClientId(idOf(client));
    dispatch(setSelectedClient(client));
    setFormOpen(true);
  };
  const onFormChange = (field, value) => setFormData((prev) => ({ ...prev, [field]: value }));

  const buildPayload = () => {
    const services = Array.isArray(formData.services) ? formData.services : [];
    return {
      ...formData,
      lifecycleStage,
      gstin: formData.gstNumber || '',
      clientType: ['Individual', 'Business', 'Company'].includes(formData.businessType) ? formData.businessType : 'Business',
      totalRevenue: formData.totalRevenue === '' || formData.totalRevenue === null || formData.totalRevenue === undefined ? 0 : Number(formData.totalRevenue),
      pendingFees: formData.pendingFees === '' || formData.pendingFees === null || formData.pendingFees === undefined ? 0 : Number(formData.pendingFees),
      services,
      requiredDocuments: ['photo', 'aadhaarCard', 'panCard'],
      complianceProfile: {
        gstEnabled: services.includes('GST Filing'),
        itrEnabled: services.includes('ITR Filing'),
        tdsEnabled: services.includes('TDS Return'),
        advanceTaxEnabled: false,
        companyRegistrationEnabled: services.includes('Company Registration'),
        bookkeepingEnabled: services.includes('Bookkeeping'),
        auditEnabled: services.includes('Audit'),
        consultationEnabled: services.includes('Consultation'),
      },
      serviceProfile: {
        companyRegistrationType: formData.companyRegistrationType,
        tdsReturnType: formData.tdsReturnType,
        bookkeepingFrequency: formData.bookkeepingFrequency,
        auditType: formData.auditType,
        consultationTopic: formData.consultationTopic,
      },
      automationSetup: {
        createGST: Boolean(formData.autoCreateGST),
        gst: { returnType: formData.gstReturnType, period: formData.gstPeriod, dueDate: formData.gstDueDate, status: formData.gstStatus },
        createITR: Boolean(formData.autoCreateITR),
        itr: { ay: formData.itrAssessmentYear, itrType: formData.itrType, dueDate: formData.itrDueDate, status: formData.itrStatus },
        createServiceTasks: Boolean(formData.autoCreateServiceTasks),
        serviceTaskDefaults: {
          companyRegistration: { registrationType: formData.companyRegistrationType, dueDate: formData.companyRegistrationDueDate, fee: formData.companyRegistrationFee, status: 'docs_pending' },
          tds: { returnType: formData.tdsReturnType, period: formData.tdsPeriod, dueDate: formData.tdsDueDate, fee: formData.tdsFee, status: 'pending' },
          bookkeeping: { frequency: formData.bookkeepingFrequency, period: formData.bookkeepingPeriod, dueDate: formData.bookkeepingDueDate, fee: formData.bookkeepingFee, status: 'docs_pending' },
          audit: { auditType: formData.auditType, period: formData.auditPeriod, dueDate: formData.auditDueDate, fee: formData.auditFee, status: 'docs_pending' },
          consultation: { topic: formData.consultationTopic, dueDate: formData.consultationDate, fee: formData.consultationFee, status: 'pending', notes: formData.consultationNotes },
        },
      },
    };
  };

  const handleSave = async () => {
    if (!formData.name?.trim() || !formData.company?.trim() || !formData.email?.trim() || !formData.phone?.trim() || !formData.assignee?.trim()) {
      dispatch(showSnackbar({ severity: 'warning', message: 'Please fill Client Name, Company, Email, Phone and Assignee.' }));
      return;
    }
    setSaving(true);
    try {
      const payload = buildPayload();
      let saved;
      if (formMode === 'add') saved = await dispatch(addClient(payload)).unwrap();
      else saved = await dispatch(updateClient({ id: editingClientId || idOf(selectedClient), data: payload })).unwrap();
      await refreshAll();
      dispatch(setSelectedClient(saved));
      setFormOpen(false);
      setEditingClientId(null);
      dispatch(showSnackbar({ severity: 'success', message: formMode === 'add' ? 'Client created with documents and automation setup.' : 'Client updated and cards refreshed.' }));
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error || 'Client save failed.' }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await dispatch(deleteClient(idOf(deleteTarget))).unwrap();
      await refreshAll();
      dispatch(setSelectedClient(null));
      dispatch(showSnackbar({ severity: 'success', message: 'Client and linked records deleted. Counts refreshed.' }));
      setDeleteTarget(null);
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error || 'Delete failed.' }));
    } finally {
      setDeleting(false);
    }
  };


  const handleConvertLeadToClient = async (client) => {
    try {
      await dispatch(updateClient({ id: idOf(client), data: { lifecycleStage: 'client' } })).unwrap();
      await refreshAll();
      dispatch(showSnackbar({ severity: 'success', message: `${client.name} moved to Clients page.` }));
    } catch (error) {
      dispatch(showSnackbar({ severity: 'error', message: error || 'Move to Clients failed.' }));
    }
  };

  const currentSelectedClient = selectedClient ? clients.find((client) => idOf(client) === idOf(selectedClient)) || selectedClient : null;

  return (
    <Box>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 900 }}>{isLeadPage ? 'Lead Client Management' : 'Client Management'}</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>{isLeadPage ? 'New clients only: capture enquiries, KYC, documents and planned services before converting to old clients.' : 'Old/active clients only: manage ongoing CA work, KYC, documents and automation setup.'}</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>{isLeadPage ? 'Add Lead Client' : 'Add Client'}</Button>
      </Stack>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} md={3}><StatCard title={isLeadPage ? 'Total Lead Clients' : 'Total Clients'} value={stats.total} subtitle={`${stats.active} active`} color={theme.palette.primary.main} icon={<PeopleIcon />} /></Grid>
        <Grid item xs={6} md={3}><StatCard title="Docs Complete" value={stats.completedDocs} subtitle={`${stats.pendingDocs} pending`} color="#10B981" icon={<CheckCircleIcon />} /></Grid>
        <Grid item xs={6} md={3}><StatCard title="Revenue" value={money(stats.revenue)} subtitle="Client value" color="#F59E0B" icon={<PaymentsIcon />} /></Grid>
        <Grid item xs={6} md={3}><StatCard title="Pending Fees" value={money(stats.pendingFees)} subtitle="Follow-up needed" color="#EF4444" icon={<WarningAmberIcon />} /></Grid>
      </Grid>

      <Card sx={{ p: 2, mb: 3, border: '1px solid', borderColor: 'divider' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <TextField size="small" fullWidth placeholder={isLeadPage ? 'Search lead client, company, email, GSTIN, PAN...' : 'Search client, company, email, GSTIN, PAN...'} value={query} onChange={(event) => setQuery(event.target.value)} InputProps={{ startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.disabled' }} /> }} />
          <FormControl size="small" sx={{ minWidth: 160 }}><InputLabel>Status</InputLabel><Select value={statusFilter} label="Status" onChange={(event) => setStatusFilter(event.target.value)}><MenuItem value="all">All Status</MenuItem><MenuItem value="active">Active</MenuItem><MenuItem value="inactive">Inactive</MenuItem></Select></FormControl>
          <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel>Document Status</InputLabel><Select value={docFilter} label="Document Status" onChange={(event) => setDocFilter(event.target.value)}><MenuItem value="all">All Documents</MenuItem><MenuItem value="completed">Completed</MenuItem><MenuItem value="partial">Partial</MenuItem><MenuItem value="pending">Pending</MenuItem></Select></FormControl>
        </Stack>
      </Card>

      {loading && <LinearProgress sx={{ mb: 2 }} />}
      {filteredClients.length === 0 ? <Alert severity="info">{isLeadPage ? 'No lead clients found. Add a new lead client here.' : 'No old clients found. Add or convert a client to manage ongoing CA work.'}</Alert> : <Grid container spacing={2.25}>{filteredClients.map((client) => <Grid item xs={12} md={6} lg={4} key={idOf(client)}><ClientCard client={client} isLeadPage={isLeadPage} onConvert={handleConvertLeadToClient} onOpen={(item) => dispatch(setSelectedClient(item))} onEdit={openEdit} onDelete={setDeleteTarget} /></Grid>)}</Grid>}

      <ClientFormDrawer open={formOpen} mode={formMode} formData={formData} onChange={onFormChange} onClose={() => { setFormOpen(false); setEditingClientId(null); }} onSubmit={handleSave} saving={saving} />
      <ClientDetailDrawer client={formOpen ? null : currentSelectedClient} onClose={() => dispatch(setSelectedClient(null))} onEdit={openEdit} onDelete={setDeleteTarget} gstFilings={gstFilings} itrFilings={itrFilings} invoices={invoices} />
      <DeleteDialog client={deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} deleting={deleting} />
    </Box>
  );
};

export default ClientsPage;
