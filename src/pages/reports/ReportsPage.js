import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Chip, Grid, LinearProgress, Stack, Typography } from '@mui/material';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { reportsAPI } from '@/services/api';

const sum = (arr, key) => (arr || []).reduce((a, b) => a + (b[key] || 0), 0);
const asChart = (arr) => (arr || []).map((x) => ({ name: x._id || 'unknown', count: x.count, value: x.total || x.taxAmount || x.taxPayable || x.count }));

const ReportsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { reportsAPI.getAll().then(setData).finally(() => setLoading(false)); }, []);
  if (loading) return <Box p={3}><LinearProgress /></Box>;
  return (
    <Box p={3}>
      <Typography variant="h4" fontWeight={900}>Reports & Compliance Analytics</Typography>
      <Typography color="text.secondary" mb={3}>GST, ITR, payment, automation and client risk reports.</Typography>
      <Grid container spacing={2} mb={2}>
        <Grid item xs={12} md={4}><Card sx={{ borderRadius: 3 }}><CardContent><Typography color="text.secondary">GST Cases</Typography><Typography variant="h4" fontWeight={800}>{sum(data.gst, 'count')}</Typography></CardContent></Card></Grid>
        <Grid item xs={12} md={4}><Card sx={{ borderRadius: 3 }}><CardContent><Typography color="text.secondary">ITR Cases</Typography><Typography variant="h4" fontWeight={800}>{sum(data.itr, 'count')}</Typography></CardContent></Card></Grid>
        <Grid item xs={12} md={4}><Card sx={{ borderRadius: 3 }}><CardContent><Typography color="text.secondary">Invoice Value</Typography><Typography variant="h4" fontWeight={800}>₹{sum(data.invoices, 'total').toLocaleString('en-IN')}</Typography></CardContent></Card></Grid>
      </Grid>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}><Card sx={{ borderRadius: 3 }}><CardContent><Typography variant="h6" fontWeight={800}>GST Status</Typography><ResponsiveContainer width="100%" height={260}><BarChart data={asChart(data.gst)}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" /></BarChart></ResponsiveContainer></CardContent></Card></Grid>
        <Grid item xs={12} md={6}><Card sx={{ borderRadius: 3 }}><CardContent><Typography variant="h6" fontWeight={800}>ITR Status</Typography><ResponsiveContainer width="100%" height={260}><BarChart data={asChart(data.itr)}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="count" /></BarChart></ResponsiveContainer></CardContent></Card></Grid>
        <Grid item xs={12}><Card sx={{ borderRadius: 3 }}><CardContent><Typography variant="h6" fontWeight={800} mb={1}>Upcoming / Risk Calendar</Typography><Stack spacing={1}>{(data.calendar || []).slice(0, 20).map((x) => <Stack key={x._id} direction="row" justifyContent="space-between"><Typography>{x.client} · {x.returnType} · {x.period}</Typography><Chip label={x.status} size="small" color={x.status === 'overdue' ? 'error' : 'default'} /></Stack>)}</Stack></CardContent></Card></Grid>
      </Grid>
    </Box>
  );
};
export default ReportsPage;
