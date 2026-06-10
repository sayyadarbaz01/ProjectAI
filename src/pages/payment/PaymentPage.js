import React, { useEffect, useState } from 'react';
import { Box, Grid, Card, Typography, Chip, Button, Drawer, IconButton, Divider, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Skeleton, Tooltip, Avatar } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useSelector, useDispatch } from 'react-redux';
import { fetchInvoices, updateInvoice, setSelectedInvoice, createInvoice } from '@/redux/slices/paymentSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';
import { paymentGatewayAPI, whatsappAPI } from '@/services/api';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RT, ResponsiveContainer } from 'recharts';
import StatCard from '@/components/common/StatCard';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import ReceiptIcon from '@mui/icons-material/Receipt';
import PendingIcon from '@mui/icons-material/Pending';
import WarningIcon from '@mui/icons-material/Warning';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import PrintIcon from '@mui/icons-material/Print';
import AddIcon from '@mui/icons-material/Add';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import LinkIcon from '@mui/icons-material/Link';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

const statusConfig = {
  paid:    { label: 'Paid',    color: '#10B981', bg: 'rgba(16,185,129,0.1)' },
  pending: { label: 'Pending', color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  overdue: { label: 'Overdue', color: '#EF4444', bg: 'rgba(239,68,68,0.1)'  },
  draft:   { label: 'Draft',   color: '#94A3B8', bg: 'rgba(148,163,184,0.1)'},
};

const InvoiceDrawer = ({ invoice, onClose, onSendPaymentLink, onMarkPaid }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  if (!invoice) return null;
  const sc = statusConfig[invoice.status];

  const handleSendUPI = () => onSendPaymentLink(invoice);

  return (
    <Drawer anchor="right" open={Boolean(invoice)} onClose={onClose} PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, p: 3 } }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>Invoice Preview</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Tooltip title="Print/Save invoice PDF"><IconButton size="small" onClick={() => window.print()}><DownloadIcon fontSize="small" /></IconButton></Tooltip>
          <Tooltip title="Print"><IconButton size="small"><PrintIcon fontSize="small" /></IconButton></Tooltip>
          <IconButton size="small" onClick={onClose}><CloseIcon /></IconButton>
        </Box>
      </Box>

      {/* Invoice header */}
      <Box sx={{ p: 3, borderRadius: 3, background: 'linear-gradient(135deg,#4F46E5,#7C3AED)', mb: 3, color: '#fff' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Box>
            <Typography sx={{ fontSize: 22, fontWeight: 800, fontFamily: "'Fraunces',serif" }}>TaxFlow AI</Typography>
            <Typography sx={{ fontSize: 12, opacity: 0.8 }}>Tax & Compliance Services</Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>{invoice._id || invoice.id}</Typography>
            <Chip label={sc?.label} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', fontWeight: 600, mt: 0.5 }} />
          </Box>
        </Box>
        <Divider sx={{ borderColor: 'rgba(255,255,255,0.2)', mb: 2 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box><Typography sx={{ fontSize: 11, opacity: 0.7, fontFamily: "'JetBrains Mono',monospace" }}>BILLED TO</Typography><Typography sx={{ fontWeight: 700 }}>{invoice.client}</Typography></Box>
          <Box sx={{ textAlign: 'right' }}><Typography sx={{ fontSize: 11, opacity: 0.7, fontFamily: "'JetBrains Mono',monospace" }}>DUE DATE</Typography><Typography sx={{ fontWeight: 700 }}>{invoice.dueDate}</Typography></Box>
        </Box>
      </Box>

      {/* Line items */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ p: 2, borderRadius: 2, border: `1px solid ${theme.palette.divider}`, mb: 1.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
            <Typography sx={{ fontSize: 14, fontWeight: 500 }}>{invoice.service}</Typography>
            <Typography sx={{ fontSize: 14, fontWeight: 700, fontFamily: "'JetBrains Mono',monospace" }}>Rs {invoice.amount?.toLocaleString()}</Typography>
          </Box>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>Professional Service Fee</Typography>
        </Box>
      </Box>

      {/* Totals */}
      <Box sx={{ p: 2.5, borderRadius: 2, bgcolor: theme.palette.mode === 'dark' ? 'rgba(241,245,249,0.03)' : 'rgba(15,23,42,0.02)', mb: 3 }}>
        {[['Subtotal', `Rs ${invoice.amount?.toLocaleString()}`], ['GST (18%)', `Rs ${invoice.gst?.toLocaleString()}`]].map(([k, v]) => (
          <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{k}</Typography>
            <Typography sx={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace" }}>{v}</Typography>
          </Box>
        ))}
        <Divider sx={{ my: 1.5 }} />
        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Typography sx={{ fontSize: 16, fontWeight: 800 }}>Total Amount</Typography>
          <Typography sx={{ fontSize: 22, fontWeight: 800, color: '#10B981', fontFamily: "'Outfit',sans-serif" }}>Rs {invoice.total?.toLocaleString()}</Typography>
        </Box>
      </Box>

      {/* UPI Link */}
      <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)', mb: 3 }}>
        <Typography sx={{ fontSize: 12, fontWeight: 700, color: '#818CF8', mb: 1 }}>UPI Payment Link</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography sx={{ fontSize: 11, color: 'text.secondary', fontFamily: "'JetBrains Mono',monospace", flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{invoice.upiLink}</Typography>
          <IconButton size="small" onClick={handleSendUPI}><ContentCopyIcon sx={{ fontSize: 16 }} /></IconButton>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 1.5 }}>
        {invoice.status !== 'paid' && (
          <Button variant="contained" fullWidth startIcon={<CheckCircleIcon />} onClick={() => onMarkPaid(invoice)} sx={{ fontWeight: 700 }}>Mark as Paid</Button>
        )}
        <Button variant="outlined" fullWidth startIcon={<WhatsAppIcon />} onClick={handleSendUPI} sx={{ fontWeight: 600, borderColor: 'rgba(37,211,102,0.4)', color: '#25D366', '&:hover': { borderColor: '#25D366', bgcolor: 'rgba(37,211,102,0.05)' } }}>Send via WhatsApp</Button>
      </Box>
    </Drawer>
  );
};

const PaymentPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const { invoices, loading, selectedInvoice } = useSelector(s => s.payments);

  useEffect(() => { dispatch(fetchInvoices()); }, [dispatch]);

  const handleCreateInvoice = async () => {
    const client = window.prompt('Client name for invoice');
    if (!client) return;
    const service = window.prompt('Service name', 'Tax Consultation');
    if (!service) return;
    const amount = Number(window.prompt('Base amount before GST', '1000') || 0);
    if (!amount) {
      dispatch(showSnackbar({ message: 'Valid amount is required.', severity: 'warning' }));
      return;
    }
    const dueDate = window.prompt('Due date YYYY-MM-DD', new Date().toISOString().slice(0, 10));
    try {
      await dispatch(createInvoice({ client, service, amount, dueDate, status: 'pending' })).unwrap();
      dispatch(showSnackbar({ message: 'Invoice created in MongoDB.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error || 'Invoice creation failed.', severity: 'error' }));
    }
  };

  const handleMarkPaid = async (invoice) => {
    try {
      await dispatch(updateInvoice({ id: invoice._id || invoice.id, data: { status: 'paid', paymentStatus: 'paid', paidAt: new Date().toISOString() } })).unwrap();
      dispatch(showSnackbar({ message: 'Invoice marked as paid in MongoDB.', severity: 'success' }));
      dispatch(setSelectedInvoice(null));
    } catch (error) {
      dispatch(showSnackbar({ message: error || 'Mark paid failed.', severity: 'error' }));
    }
  };

  const handleSendPaymentLink = async (invoice) => {
    try {
      const tx = await paymentGatewayAPI.createOrder(invoice._id || invoice.id);
      const link = tx?.paymentLink || invoice.upiLink || '';
      if (link) await navigator.clipboard?.writeText(link);
      await whatsappAPI.sendMessage({
        clientId: invoice.clientId,
        client: invoice.client,
        phone: invoice.phone || invoice.clientPhone || '',
        type: 'payment',
        message: `Payment reminder for ${invoice.invoiceNumber || invoice._id}: Rs ${Number(invoice.total || 0).toLocaleString('en-IN')}. Pay here: ${link || 'Payment order created.'}`,
      });
      await dispatch(fetchInvoices()).unwrap();
      dispatch(showSnackbar({ message: 'Payment order created and WhatsApp log/sending completed.', severity: 'success' }));
    } catch (error) {
      dispatch(showSnackbar({ message: error.response?.data?.message || error.message || 'Payment link failed.', severity: 'error' }));
    }
  };

  const paid    = invoices.filter(i => i.status === 'paid').reduce((a, b) => a + b.total, 0);
  const pending = invoices.filter(i => i.status === 'pending').reduce((a, b) => a + b.total, 0);
  const overdue = invoices.filter(i => i.status === 'overdue').reduce((a, b) => a + b.total, 0);

  const pendingFeeClients = invoices.filter((inv) => ['pending', 'overdue'].includes(inv.status)).map((inv) => ({ id: inv._id || inv.id, name: inv.client, company: inv.service, pendingFees: Number(inv.total || 0), invoice: inv }));
  const totalPendingFees  = pendingFeeClients.reduce((a, b) => a + b.pendingFees, 0);

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: "'Fraunces',serif" }}>Billing & Payments</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Invoices, UPI links, pending fees and payment tracking</Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleCreateInvoice}>+ Create Invoice</Button>
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard title="Collected" value={`Rs ${(paid/1000).toFixed(0)}K`} icon={AttachMoneyIcon} color="#10B981" trend={12.5} loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Pending"   value={`Rs ${(pending/1000).toFixed(0)}K`} icon={PendingIcon} color="#F59E0B" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Overdue"   value={`Rs ${(overdue/1000).toFixed(0)}K`} icon={WarningIcon} color="#EF4444" loading={loading} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Invoices"  value={invoices.length} icon={ReceiptIcon} color="#6366F1" loading={loading} /></Grid>
      </Grid>

      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        {/* Revenue chart */}
        <Grid item xs={12} lg={8}>
          <Card sx={{ p: 3, height: 260 }}>
            <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 0.5 }}>Revenue Trend</Typography>
            <Typography sx={{ fontSize: 12, color: 'text.secondary', mb: 2 }}>Monthly collection — FY 2024-25</Typography>
            <ResponsiveContainer width="100%" height={175}>
              <AreaChart data={invoices.slice(-6).map((inv, i) => ({ month: inv.date || `M${i+1}`, revenue: inv.total || 0 }))}>
                <defs>
                  <linearGradient id="payGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(241,245,249,0.05)' : 'rgba(15,23,42,0.06)'} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} />
                <YAxis tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} tickFormatter={v => `Rs ${v/1000}K`} />
                <RT contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, fontFamily: "'Outfit'" }} formatter={v => `Rs ${(v/1000).toFixed(0)}K`} />
                <Area type="monotone" dataKey="revenue" stroke="#10B981" strokeWidth={2.5} fill="url(#payGrad)" dot={{ r: 3, fill: '#10B981' }} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </Grid>

        {/* Pending fees tracker */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ p: 3, height: 260, display: 'flex', flexDirection: 'column' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Pending Fees Tracker</Typography>
              <Typography sx={{ fontSize: 20, fontWeight: 800, color: '#EF4444' }}>Rs {(totalPendingFees/1000).toFixed(0)}K</Typography>
            </Box>
            <Box sx={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 1.25 }}>
              {pendingFeeClients.map(c => (
                <Box key={c.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 2, bgcolor: isDark ? 'rgba(239,68,68,0.04)' : 'rgba(239,68,68,0.03)', border: '1px solid rgba(239,68,68,0.12)' }}>
                  <Avatar sx={{ width: 30, height: 30, bgcolor: '#EF4444', fontSize: 11, fontWeight: 700 }}>{c.name.split(' ').map(n=>n[0]).join('')}</Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</Typography>
                    <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{c.company}</Typography>
                  </Box>
                  <Box sx={{ textAlign: 'right' }}>
                    <Typography sx={{ fontSize: 13, fontWeight: 800, color: '#EF4444' }}>Rs {c.pendingFees.toLocaleString()}</Typography>
                    <IconButton size="small" sx={{ p: 0.25, color: '#25D366' }} onClick={() => handleSendPaymentLink(c.invoice)}><WhatsAppIcon sx={{ fontSize: 14 }} /></IconButton>
                  </Box>
                </Box>
              ))}
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* Invoice table */}
      <Card>
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${theme.palette.divider}`, flexWrap: 'wrap', gap: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 15 }}>All Invoices</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {Object.entries(statusConfig).map(([k, v]) => (
              <Chip key={k} label={`${invoices.filter(i => i.status === k).length} ${v.label}`} size="small" sx={{ bgcolor: v.bg, color: v.color, fontWeight: 600, fontSize: 11 }} />
            ))}
          </Box>
        </Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['Invoice ID','Client','Service','Amount','GST','Total','Status','Due Date','Actions'].map(h => (
                  <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'JetBrains Mono',monospace", whiteSpace: 'nowrap', py: 1.5 }}>{h}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? Array(5).fill(0).map((_, i) => (
                <TableRow key={i}>{Array(9).fill(0).map((_, j) => <TableCell key={j}><Skeleton height={28} /></TableCell>)}</TableRow>
              )) : invoices.map(inv => (
                <TableRow key={inv._id || inv.id} hover onClick={() => dispatch(setSelectedInvoice(inv))} sx={{ cursor: 'pointer' }}>
                  <TableCell sx={{ fontSize: 13, fontWeight: 700, color: '#6366F1', fontFamily: "'JetBrains Mono',monospace" }}>{inv._id || inv.id}</TableCell>
                  <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>{inv.client}</TableCell>
                  <TableCell sx={{ fontSize: 12, color: 'text.secondary', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{inv.service}</TableCell>
                  <TableCell sx={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace" }}>Rs {inv.amount?.toLocaleString()}</TableCell>
                  <TableCell sx={{ fontSize: 13, fontFamily: "'JetBrains Mono',monospace", color: '#F59E0B' }}>Rs {inv.gst?.toLocaleString()}</TableCell>
                  <TableCell sx={{ fontSize: 13, fontWeight: 800, fontFamily: "'JetBrains Mono',monospace" }}>Rs {inv.total?.toLocaleString()}</TableCell>
                  <TableCell><Chip label={statusConfig[inv.status]?.label} size="small" sx={{ bgcolor: statusConfig[inv.status]?.bg, color: statusConfig[inv.status]?.color, fontWeight: 600, fontSize: 11 }} /></TableCell>
                  <TableCell sx={{ fontSize: 12, color: 'text.secondary', fontFamily: "'JetBrains Mono',monospace" }}>{inv.dueDate}</TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <Tooltip title="Send UPI link via WhatsApp">
                      <IconButton size="small" sx={{ color: '#25D366' }} onClick={() => handleSendPaymentLink(inv)}><WhatsAppIcon sx={{ fontSize: 16 }} /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <InvoiceDrawer invoice={selectedInvoice} onClose={() => dispatch(setSelectedInvoice(null))} onSendPaymentLink={handleSendPaymentLink} onMarkPaid={handleMarkPaid} />
    </Box>
  );
};
export default PaymentPage;
