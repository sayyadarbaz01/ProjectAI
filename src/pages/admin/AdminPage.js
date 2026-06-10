import React, { useState, useEffect } from 'react';
import { Box, Grid, Card, Typography, Chip, Avatar, Tabs, Tab, Button, LinearProgress, Divider, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { adminAPI } from '@/services/api';
import StatCard from '@/components/common/StatCard';
import PeopleIcon from '@mui/icons-material/People';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import SubscriptionsIcon from '@mui/icons-material/Subscriptions';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SecurityIcon from '@mui/icons-material/Security';
import BarChartIcon from '@mui/icons-material/BarChart';
import GroupIcon from '@mui/icons-material/Group';

const auditLogs = [
  { id: 1, user: 'Arjun Sharma', action: 'Updated lead status', resource: 'Lead #1234', time: '5 min ago', type: 'update' },
  { id: 2, user: 'Priya Mehta', action: 'Created new invoice', resource: 'INV-2024-007', time: '23 min ago', type: 'create' },
  { id: 3, user: 'Sunita Patel', action: 'Sent WhatsApp campaign', resource: 'GST Reminder Nov', time: '1 hour ago', type: 'action' },
  { id: 4, user: 'Vikram Nair', action: 'Exported client data', resource: 'Clients export.csv', time: '2 hours ago', type: 'export' },
  { id: 5, user: 'Rahul Verma', action: 'Deleted lead', resource: 'Lead #1198', time: '3 hours ago', type: 'delete' },
  { id: 6, user: 'Arjun Sharma', action: 'Changed system settings', resource: 'Notification config', time: '5 hours ago', type: 'settings' },
];

const actionColors = {
  update: '#6366F1',
  create: '#10B981',
  action: '#06B6D4',
  export: '#F59E0B',
  delete: '#EF4444',
  settings: '#8B5CF6',
};

const planData = [
  { name: 'Enterprise', count: 45, color: '#6366F1' },
  { name: 'Pro', count: 320, color: '#06B6D4' },
  { name: 'Basic', count: 615, color: '#10B981' },
  { name: 'Free', count: 260, color: '#94A3B8' },
];

const AdminPage = () => {
  const theme = useTheme();

  const [adminData, setAdminData] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [stats, userList] = await Promise.all([adminAPI.getStats(), adminAPI.getUsers()]);
        setAdminData(stats);
        setUsers(userList);
      } catch (err) {
        console.error('Admin data load failed:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const stats = adminData || { totalUsers:0, userGrowth:0, totalRevenue:0, revenueGrowth:0, activeSubscriptions:0, subscriptionGrowth:0, supportTickets:0, ticketResolution:0 };

  const isDark = theme.palette.mode === 'dark';
  const [tab, setTab] = useState(0);

  const totalUsers = planData.reduce((a, b) => a + b.count, 0);

  return (
    <Box sx={{ animation: 'fadeInUp 0.4s ease forwards' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 2.5, background: 'linear-gradient(135deg, #EF4444, #DC2626)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <AdminPanelSettingsIcon sx={{ color: '#fff', fontSize: 24 }} />
        </Box>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: "'Fraunces', serif" }}>Admin Dashboard</Typography>
          <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Platform-wide analytics and user management</Typography>
        </Box>
        <Chip label="Super Admin" size="small" icon={<SecurityIcon />} sx={{ ml: 'auto', bgcolor: 'rgba(239,68,68,0.1)', color: '#EF4444', fontWeight: 700, '& .MuiChip-icon': { color: '#EF4444' } }} />
      </Box>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={6} sm={3}><StatCard title="Total Users" value={stats.totalUsers.toLocaleString()} icon={PeopleIcon} color="#6366F1" trend={stats.userGrowth} trendLabel="vs last month" /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="MRR" value="₹12.5L" icon={AttachMoneyIcon} color="#10B981" trend={stats.revenueGrowth} trendLabel="monthly recurring" /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Subscriptions" value={stats.activeSubscriptions} icon={SubscriptionsIcon} color="#06B6D4" trend={stats.subscriptionGrowth} /></Grid>
        <Grid item xs={6} sm={3}><StatCard title="Support Tickets" value={stats.supportTickets} icon={SupportAgentIcon} color="#F59E0B" subtitle={`${stats.ticketResolution}% resolved`} /></Grid>
      </Grid>

      <Card sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ px: 2, borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}` }}>
          <Tab label="Revenue" sx={{ fontWeight: 600, fontSize: 13, textTransform: 'none' }} />
          <Tab label="Users" sx={{ fontWeight: 600, fontSize: 13, textTransform: 'none' }} />
          <Tab label="Team" sx={{ fontWeight: 600, fontSize: 13, textTransform: 'none' }} />
          <Tab label="Audit Logs" sx={{ fontWeight: 600, fontSize: 13, textTransform: 'none' }} />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {/* Revenue Tab */}
          {tab === 0 && (
            <Grid container spacing={3}>
              <Grid item xs={12} lg={8}>
                <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 2 }}>Monthly Revenue (₹) — All Plans</Typography>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={[]}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(241,245,249,0.05)' : 'rgba(15,23,42,0.06)'} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} tickFormatter={v => `₹${v / 1000}K`} />
                    <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8 }} formatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                    <Bar dataKey="revenue" name="Revenue" fill="#6366F1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target" fill="#06B6D4" radius={[4, 4, 0, 0]} opacity={0.5} />
                  </BarChart>
                </ResponsiveContainer>
              </Grid>
              <Grid item xs={12} lg={4}>
                <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 2 }}>Revenue by Plan</Typography>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={planData.filter(p => p.name !== 'Free')} cx="50%" cy="50%" outerRadius={80} dataKey="count" paddingAngle={3}>
                      {planData.filter(p => p.name !== 'Free').map((entry, i) => (
                        <Cell key={i} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                {planData.map(p => (
                  <Box key={p.name} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: p.color, flexShrink: 0 }} />
                    <Typography sx={{ flex: 1, fontSize: 13, color: 'text.secondary' }}>{p.name}</Typography>
                    <Typography sx={{ fontSize: 13, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{p.count}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>({Math.round(p.count / totalUsers * 100)}%)</Typography>
                  </Box>
                ))}
              </Grid>
            </Grid>
          )}

          {/* Users Tab */}
          {tab === 1 && (
            <Box>
              <Box sx={{ display: 'flex', gap: 3, mb: 3, flexWrap: 'wrap' }}>
                {planData.map(p => (
                  <Box key={p.name} sx={{ textAlign: 'center' }}>
                    <Typography sx={{ fontSize: 28, fontWeight: 800, color: p.color }}>{p.count}</Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{p.name} Plan</Typography>
                    <LinearProgress variant="determinate" value={Math.round(p.count / totalUsers * 100)} sx={{ mt: 0.75, height: 4, borderRadius: 2, bgcolor: `${p.color}20`, '& .MuiLinearProgress-bar': { bgcolor: p.color } }} />
                  </Box>
                ))}
              </Box>
              <Divider sx={{ mb: 3 }} />
              <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 2 }}>New User Growth</Typography>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={[]}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(241,245,249,0.05)' : 'rgba(15,23,42,0.06)'} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} />
                  <YAxis tick={{ fontSize: 11, fill: isDark ? '#64748B' : '#94A3B8', fontFamily: "'JetBrains Mono'" }} />
                  <Tooltip contentStyle={{ background: 'rgba(17,24,39,0.95)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8 }} />
                  <Line type="monotone" dataKey="clients" name="New Users" stroke="#6366F1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366F1' }} />
                </LineChart>
              </ResponsiveContainer>
            </Box>
          )}

          {/* Team Tab */}
          {tab === 2 && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Team Members</Typography>
                <Button variant="contained" size="small">Invite Member</Button>
              </Box>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {users.map(u => (
                  <Box key={u.id} sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, borderRadius: 2, border: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}`, flexWrap: 'wrap' }}>
                    <Avatar sx={{ width: 42, height: 42, bgcolor: '#6366F1', fontWeight: 700 }}>{u.avatar}</Avatar>
                    <Box sx={{ flex: 1, minWidth: 160 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{u.name}</Typography>
                      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{u.email}</Typography>
                    </Box>
                    <Chip label={u.role} size="small" sx={{ bgcolor: 'rgba(99,102,241,0.1)', color: '#818CF8', fontWeight: 600 }} />
                    <Chip label={u.plan} size="small" sx={{ bgcolor: u.plan === 'Enterprise' ? 'rgba(16,185,129,0.1)' : u.plan === 'Pro' ? 'rgba(6,182,212,0.1)' : 'rgba(148,163,184,0.1)', color: u.plan === 'Enterprise' ? '#10B981' : u.plan === 'Pro' ? '#06B6D4' : '#94A3B8', fontWeight: 600 }} />
                    <Chip label={u.status} size="small" sx={{ bgcolor: u.status === 'active' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: u.status === 'active' ? '#10B981' : '#EF4444', fontWeight: 600 }} />
                    <Typography sx={{ fontSize: 12, color: 'text.disabled', fontFamily: "'JetBrains Mono', monospace" }}>Joined {u.joined}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}

          {/* Audit Logs Tab */}
          {tab === 3 && (
            <Box>
              <Typography sx={{ fontWeight: 700, fontSize: 15, mb: 2 }}>Recent Audit Logs</Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      {['User', 'Action', 'Resource', 'Time', 'Type'].map(h => (
                        <TableCell key={h} sx={{ fontSize: 11, fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: "'JetBrains Mono', monospace" }}>{h}</TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {auditLogs.map(log => (
                      <TableRow key={log.id} hover>
                        <TableCell>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Avatar sx={{ width: 26, height: 26, bgcolor: '#6366F1', fontSize: 10, fontWeight: 700 }}>{log.user.split(' ').map(n => n[0]).join('')}</Avatar>
                            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{log.user.split(' ')[0]}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell sx={{ fontSize: 13 }}>{log.action}</TableCell>
                        <TableCell sx={{ fontSize: 12, color: 'text.secondary', fontFamily: "'JetBrains Mono', monospace" }}>{log.resource}</TableCell>
                        <TableCell sx={{ fontSize: 12, color: 'text.disabled' }}>{log.time}</TableCell>
                        <TableCell>
                          <Chip label={log.type} size="small" sx={{ bgcolor: `${actionColors[log.type]}15`, color: actionColors[log.type], fontWeight: 600, fontSize: 10, textTransform: 'capitalize' }} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          )}
        </Box>
      </Card>
    </Box>
  );
};

export default AdminPage;
