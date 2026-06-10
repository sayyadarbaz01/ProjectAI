import { useState, useEffect, memo, useCallback } from 'react';
import {
  Box, Grid, Card, Typography, Chip, Avatar, Skeleton,
  Button, LinearProgress, InputBase,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useSelector, useDispatch } from 'react-redux';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as RT, ResponsiveContainer,
} from 'recharts';
import { useNavigate, useLocation } from 'react-router-dom';
import { fetchDashboardStats } from '@/redux/slices/dashboardSlice';
import { dashboardAPI } from '@/services/api';
import { setNotifications } from '@/redux/slices/notificationSlice';
import StatCard from '@/components/common/StatCard';
import PeopleIcon               from '@mui/icons-material/People';
import AttachMoneyIcon           from '@mui/icons-material/AttachMoney';
import AssignmentTurnedInIcon    from '@mui/icons-material/AssignmentTurnedIn';
import TrendingUpIcon            from '@mui/icons-material/TrendingUp';
import AccountBalanceIcon        from '@mui/icons-material/AccountBalance';
import CheckCircleIcon           from '@mui/icons-material/CheckCircle';
import ArrowForwardIcon          from '@mui/icons-material/ArrowForward';
import NotificationsActiveIcon   from '@mui/icons-material/NotificationsActive';
import RadioButtonUncheckedIcon  from '@mui/icons-material/RadioButtonUnchecked';
import SearchIcon                from '@mui/icons-material/Search';

const notifColors = { deadline:'#EF4444', payment:'#10B981', lead:'#6366F1', reminder:'#F59E0B', system:'#06B6D4', document:'#F59E0B' };
const priorityColor = { high:'#EF4444', medium:'#F59E0B', low:'#10B981' };
const typeIcon = { gst:'📋', itr:'📄', payment:'💰', docs:'📎', service:'🧾' };

const CustomTooltip = memo(({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{ background:'rgba(17,24,39,0.95)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:2, p:1.5, backdropFilter:'blur(12px)' }}>
      <Typography sx={{ fontSize:12, color:'#94A3B8', mb:0.5, fontFamily:"'JetBrains Mono',monospace" }}>{label}</Typography>
      {payload.map((p, i) => (
        <Typography key={i} sx={{ fontSize:13, color:p.color, fontWeight:600 }}>
          {p.name}: {p.name === 'revenue' || p.name === 'target' ? `₹${(p.value/1000).toFixed(0)}K` : p.value}
        </Typography>
      ))}
    </Box>
  );
});
CustomTooltip.displayName = 'CustomTooltip';

const DashboardPage = () => {
  const theme   = useTheme();
  const isDark  = theme.palette.mode === 'dark';
  const navigate  = useNavigate();
  const location  = useLocation();
  const dispatch  = useDispatch();
  const { user }  = useSelector((s) => s.auth);
  const {
    stats, pendingITR, pendingGST, recentMessages, notifications,
    monthlyRevenue, serviceBreakdown, weeklyActivity, tasks: liveTasks, gstDueDates, loading,
  } = useSelector((s) => s.dashboard);

  const [doneOverrides, setDoneOverrides] = useState({});
  const [query, setQuery]   = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // Fetch dashboard data on mount
  useEffect(() => {
    dispatch(fetchDashboardStats());
  }, [dispatch]);

  // Sync notifications into notification slice
  useEffect(() => {
    if (notifications?.length) dispatch(setNotifications(notifications));
  }, [notifications, dispatch]);

  // Sync search query from URL
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setQuery(params.get('q') || '');
  }, [location.search]);

  const tasks = (liveTasks || []).map((task) => ({ ...task, done: doneOverrides[task.id] ?? task.done }));

  const runDashboardSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    setSearchLoading(true);
    try {
      const data = await dashboardAPI.search(q);
      setSearchResults(data?.results || []);
      navigate(`/app/dashboard?q=${encodeURIComponent(q)}`, { replace: true });
    } catch {
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  }, [query, navigate]);

  const openSearchResult = useCallback((result) => {
    if (result?.route) navigate(result.route);
  }, [navigate]);

  const openTask = useCallback((task) => {
    if (task?.route) navigate(task.route);
    else setDoneOverrides((prev) => ({ ...prev, [task.id]: !prev[task.id] }));
  }, [navigate]);

  const completedTasks = tasks.filter((t) => t.done).length;
  const chartColors = {
    grid: isDark ? 'rgba(241,245,249,0.05)' : 'rgba(15,23,42,0.06)',
    text: isDark ? '#64748B' : '#94A3B8',
  };

  const displayStats = stats || { totalRevenue:0, revenueGrowth:0, activeClients:0, clientGrowth:0, pendingFilings:0, filingsDue:0, totalLeads:0, leadConversion:0 };
  const displayPendingITR = pendingITR || [];
  const displayPendingGST = pendingGST || [];
  const displayMessages   = recentMessages || [];
  const displayMonthly    = monthlyRevenue || [];
  const displayService    = serviceBreakdown || [];
  const displayWeekly     = weeklyActivity || [];
  const displayNotifs     = notifications || [];
  const displayGSTDueDates = gstDueDates || [];

  const formatRevenue = (val) => {
    if (!val) return '₹0';
    if (val >= 100000) return `₹${(val/100000).toFixed(1)}L`;
    return `₹${(val/1000).toFixed(0)}K`;
  };

  return (
    <Box sx={{ animation:'fadeInUp 0.4s ease forwards' }}>

      {/* ── Welcome Banner ──────────────────────────────────────────── */}
      <Box sx={{ mb:3, p:3, borderRadius:3, background:'linear-gradient(135deg,#4F46E5 0%,#7C3AED 50%,#06B6D4 100%)', position:'relative', overflow:'hidden' }}>
        <Box sx={{ position:'absolute', top:-30, right:-30, width:200, height:200, borderRadius:'50%', background:'rgba(255,255,255,0.05)' }} />
        <Box sx={{ position:'absolute', bottom:-40, right:80, width:150, height:150, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <Typography variant="overline" sx={{ color:'rgba(255,255,255,0.7)', fontSize:11, letterSpacing:'0.1em' }}>GOOD MORNING</Typography>
        <Typography variant="h4" sx={{ color:'#fff', fontWeight:800, mt:0.5, fontFamily:"'Fraunces',serif" }}>
          {user?.name?.split(' ')[0] || 'User'} 👋
        </Typography>
        <Typography sx={{ color:'rgba(255,255,255,0.8)', mt:0.5, fontSize:14 }}>
          You have <strong style={{ color:'#fff' }}>{displayPendingITR.length} pending ITRs</strong>,{' '}
          <strong style={{ color:'#fff' }}>{displayPendingGST.length} GST returns</strong> and{' '}
          <strong style={{ color:'#fff' }}>{tasks.filter((t) => !t.done).length} tasks</strong> today.
        </Typography>
        <Box sx={{ display:'flex', gap:1, mt:2, flexWrap:'wrap' }}>
          {[
            `${displayPendingITR.length} Pending ITRs`,
            `${displayPendingGST.length} GST Due`,
            `${displayStats.filingsDue} Overdue`,
            `${displayStats.activeClients} Active Clients`,
          ].map((label) => (
            <Chip key={label} label={label} size="small" sx={{ bgcolor:'rgba(255,255,255,0.15)', color:'#fff', backdropFilter:'blur(8px)', fontWeight:600 }} />
          ))}
        </Box>
        <Box sx={{ mt:2.5, display:'flex', gap:1, alignItems:'center' }}>
          <Box sx={{ display:'flex', alignItems:'center', bgcolor:'rgba(255,255,255,0.07)', px:1.25, py:0.5, borderRadius:2, flex:1 }}>
            <SearchIcon sx={{ color:'rgba(255,255,255,0.7)', mr:1 }} />
            <InputBase
              placeholder="Search clients, leads, ITR, GST… Press Enter"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') runDashboardSearch(); }}
              sx={{ color:'#fff', fontSize:13, flex:1 }}
            />
            <Button size="small" onClick={runDashboardSearch} disabled={searchLoading} sx={{ ml:1, bgcolor:'rgba(255,255,255,0.06)', color:'#fff', textTransform:'none' }}>
              {searchLoading ? 'Searching...' : 'Search'}
            </Button>
          </Box>
        </Box>
        {query.trim() && (
          <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 2, bgcolor: 'rgba(15,23,42,0.18)', border: '1px solid rgba(255,255,255,0.08)' }}>
            <Typography sx={{ color: 'rgba(255,255,255,0.82)', fontSize: 12, mb: searchResults.length ? 1 : 0 }}>
              Global dashboard search finds Clients, Lead Clients, ITR, GST and Documents. Press Enter or Search to open matching records.
            </Typography>
            {searchResults.length > 0 && (
              <Box sx={{ display: 'grid', gap: 0.75 }}>
                {searchResults.slice(0, 6).map((result) => (
                  <Box key={`${result.type}-${result.id}`} onClick={() => openSearchResult(result)} sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1, py: 0.75, borderRadius: 1.5, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.07)', '&:hover': { bgcolor: 'rgba(255,255,255,0.12)' } }}>
                    <Chip label={result.type} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.16)', color: '#fff', fontWeight: 700, minWidth: 72 }} />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 700 }} noWrap>{result.title}</Typography>
                      <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 11 }} noWrap>{result.subtitle}</Typography>
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Box>
        )}
      </Box>

      {/* ── Stats Cards ─────────────────────────────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb:3 }}>
        {[
          { title:'Total Revenue',    value:formatRevenue(displayStats.totalRevenue), subtitle:'Paid invoices',          trend:displayStats.revenueGrowth, trendLabel:'vs last year',  icon:AttachMoneyIcon,        color:'#10B981' },
          { title:'Active Clients',   value:displayStats.activeClients,              subtitle:'All services',         trend:displayStats.clientGrowth,  trendLabel:'vs last month', icon:PeopleIcon,             color:'#6366F1' },
          { title:'Pending Filings',  value:displayStats.pendingFilings,             subtitle:`${displayStats.dueThisWeek || 0} due this week`, trend:0, trendLabel:'live DB', icon:AssignmentTurnedInIcon, color:'#F59E0B' },
          { title:'Total Leads',      value:displayStats.totalLeads,                 subtitle:`${displayStats.leadConversion}% conversion`, trend:0, icon:TrendingUpIcon, color:'#06B6D4' },
        ].map((s, i) => (
          <Grid item xs={12} sm={6} lg={3} key={i}><StatCard {...s} loading={loading} /></Grid>
        ))}
      </Grid>

      {/* ── Task Dashboard + Pending ITR Tracker ────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb:3 }}>
        <Grid item xs={12} lg={5}>
          <Card sx={{ height:420, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <Box sx={{ px:2.5, py:2, display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${isDark?'rgba(241,245,249,0.06)':'rgba(15,23,42,0.07)'}` }}>
              <Box>
                <Typography sx={{ fontWeight:700, fontSize:15 }}>Live Task Dashboard</Typography>
                <Typography sx={{ fontSize:12, color:'text.secondary' }}>Daily priorities & pending actions</Typography>
              </Box>
              <Box sx={{ textAlign:'right' }}>
                <Typography sx={{ fontSize:22, fontWeight:800, color:'#6366F1' }}>{completedTasks}/{tasks.length}</Typography>
                <Typography sx={{ fontSize:11, color:'text.secondary' }}>completed</Typography>
              </Box>
            </Box>
            <Box sx={{ px:2.5, py:1.5, borderBottom:`1px solid ${isDark?'rgba(241,245,249,0.04)':'rgba(15,23,42,0.05)'}` }}>
              <LinearProgress variant="determinate" value={tasks.length > 0 ? (completedTasks / tasks.length) * 100 : 0}
                sx={{ height:6, borderRadius:3, bgcolor:'rgba(99,102,241,0.1)', '& .MuiLinearProgress-bar':{ background:'linear-gradient(90deg,#6366F1,#8B5CF6)', borderRadius:3 } }} />
            </Box>
            <Box sx={{ flex:1, overflowY:'auto', px:2, py:1 }}>
              {loading
                ? Array(5).fill(0).map((_, i) => <Skeleton key={i} height={52} sx={{ mb:0.5, borderRadius:2 }} />)
                : tasks.map((task) => (
                  <Box key={task.id} onClick={() => openTask(task)} sx={{ display:'flex', alignItems:'center', gap:1.5, py:1.25, px:1.5, mb:0.5, borderRadius:2, cursor:'pointer', opacity:task.done?0.55:1, transition:'all 0.2s ease', '&:hover':{ bgcolor:isDark?'rgba(241,245,249,0.04)':'rgba(15,23,42,0.04)' } }}>
                    <Box sx={{ flexShrink:0 }}>
                      {task.done ? <CheckCircleIcon sx={{ fontSize:20, color:'#10B981' }} /> : <RadioButtonUncheckedIcon sx={{ fontSize:20, color:priorityColor[task.priority] }} />}
                    </Box>
                    <Box sx={{ fontSize:18, flexShrink:0 }}>{typeIcon[task.type]}</Box>
                    <Box sx={{ flex:1, minWidth:0 }}>
                      <Typography sx={{ fontSize:13, fontWeight:task.done?400:600, textDecoration:task.done?'line-through':'none', color:task.done?'text.disabled':'text.primary', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{task.title}</Typography>
                      <Typography sx={{ fontSize:11, color:'text.secondary' }}>{task.client}</Typography>
                    </Box>
                    <Chip label={task.due} size="small" sx={{ fontSize:10, fontWeight:600, bgcolor:task.due==='Today'?'rgba(239,68,68,0.1)':task.due==='Done'?'rgba(16,185,129,0.1)':'rgba(245,158,11,0.1)', color:task.due==='Today'?'#EF4444':task.due==='Done'?'#10B981':'#F59E0B', flexShrink:0 }} />
                  </Box>
                ))}
            </Box>
          </Card>
        </Grid>

        <Grid item xs={12} lg={7}>
          <Card sx={{ height:420, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <Box sx={{ px:2.5, py:2, display:'flex', alignItems:'center', justifyContent:'space-between', borderBottom:`1px solid ${isDark?'rgba(241,245,249,0.06)':'rgba(15,23,42,0.07)'}` }}>
              <Box>
                <Typography sx={{ fontWeight:700, fontSize:15 }}>Pending ITR Tracker</Typography>
                <Typography sx={{ fontSize:12, color:'text.secondary' }}>ITRs requiring immediate attention</Typography>
              </Box>
              <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/app/itr')} sx={{ fontWeight:600, fontSize:12 }}>View All</Button>
            </Box>
            <Box sx={{ flex:1, overflowY:'auto', px:2, py:1.5, display:'flex', flexDirection:'column', gap:1 }}>
              {loading
                ? Array(4).fill(0).map((_, i) => <Skeleton key={i} height={70} sx={{ borderRadius:2 }} />)
                : displayPendingITR.map((f, idx) => {
                  const color = f.status==='overdue'?'#EF4444':f.status==='docs_pending'?'#06B6D4':'#F59E0B';
                  const bg    = f.status==='overdue'?'rgba(239,68,68,0.08)':f.status==='docs_pending'?'rgba(6,182,212,0.08)':'rgba(245,158,11,0.08)';
                  return (
                    <Box key={f._id || idx} onClick={() => navigate('/app/itr')} sx={{ p:1.75, borderRadius:2, border:`1px solid ${color}25`, bgcolor:bg, display:'flex', alignItems:'center', gap:2, flexWrap:'wrap', cursor:'pointer', transition:'all 0.2s ease', '&:hover':{ borderColor:`${color}50`, boxShadow:theme.shadows[2] } }}>
                      <Avatar sx={{ width:36, height:36, bgcolor:color, fontSize:13, fontWeight:700, flexShrink:0 }}>
                        {f.client?.split(' ').map((n) => n[0]).join('') || '?'}
                      </Avatar>
                      <Box sx={{ flex:1, minWidth:140 }}>
                        <Typography sx={{ fontSize:13, fontWeight:700 }}>{f.client}</Typography>
                        <Typography sx={{ fontSize:11, color:'text.secondary', fontFamily:"'JetBrains Mono',monospace" }}>{f.itrType} • {f.ay}</Typography>
                      </Box>
                      <Box sx={{ textAlign:'right' }}>
                        <Chip label={(f.status||'').replace('_',' ').toUpperCase()} size="small" sx={{ bgcolor:`${color}15`, color, fontWeight:700, fontSize:10, mb:0.5, display:'block' }} />
                        <Typography sx={{ fontSize:11, color, fontWeight:600 }}>Due: {f.dueDate}</Typography>
                      </Box>
                      <Chip label={f.documentsReceived ? 'Docs ✓' : 'Docs Needed'} size="small" sx={{ fontSize:10, fontWeight:600, bgcolor:f.documentsReceived?'rgba(16,185,129,0.1)':'rgba(239,68,68,0.1)', color:f.documentsReceived?'#10B981':'#EF4444' }} />
                    </Box>
                  );
                })}
            </Box>
          </Card>
        </Grid>
      </Grid>

      {/* ── Revenue Chart + Service Breakdown ───────────────────────── */}
      <Grid container spacing={2.5} sx={{ mb:3 }}>
        <Grid item xs={12} lg={8}>
          <Card sx={{ p:3, height:320 }}>
            <Box sx={{ display:'flex', alignItems:'center', justifyContent:'space-between', mb:2 }}>
              <Box>
                <Typography sx={{ fontWeight:700, fontSize:15 }}>Revenue Overview</Typography>
                <Typography sx={{ fontSize:12, color:'text.secondary' }}>Monthly paid invoice revenue from MongoDB</Typography>
              </Box>
              <Chip label="Live DB" size="small" sx={{ bgcolor:'rgba(99,102,241,0.1)', color:'#818CF8', fontWeight:600 }} />
            </Box>
            {loading ? <Skeleton variant="rectangular" height={220} sx={{ borderRadius:2 }} /> : (
              <ResponsiveContainer width="100%" height={230}>
                <AreaChart data={displayMonthly} margin={{ top:5, right:10, left:0, bottom:5 }}>
                  <defs>
                    <linearGradient id="revG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#6366F1" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0}   />
                    </linearGradient>
                    <linearGradient id="tgtG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#06B6D4" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis dataKey="month" tick={{ fontSize:11, fill:chartColors.text, fontFamily:"'JetBrains Mono'" }} />
                  <YAxis tick={{ fontSize:11, fill:chartColors.text, fontFamily:"'JetBrains Mono'" }} tickFormatter={(v) => `₹${v/1000}K`} />
                  <RT content={<CustomTooltip />} />
                  <Area type="monotone" dataKey="revenue" name="revenue" stroke="#6366F1" strokeWidth={2.5} fill="url(#revG)" dot={false} />
                  <Area type="monotone" dataKey="target"  name="target"  stroke="#06B6D4" strokeWidth={2}   fill="url(#tgtG)" dot={false} strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </Card>
        </Grid>

        <Grid item xs={12} lg={4}>
          <Card sx={{ p:3, height:320 }}>
            <Typography sx={{ fontWeight:700, fontSize:15, mb:0.5 }}>Service Breakdown</Typography>
            <Typography sx={{ fontSize:12, color:'text.secondary', mb:1 }}>Client services from MongoDB</Typography>
            {loading ? <Skeleton variant="circular" width={160} height={160} sx={{ mx:'auto' }} /> : (
              <>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={displayService} cx="50%" cy="50%" innerRadius={48} outerRadius={72} paddingAngle={3} dataKey="value">
                      {displayService.map((e, i) => <Cell key={i} fill={e.color} stroke="transparent" />)}
                    </Pie>
                    <RT formatter={(v) => `${v}%`} contentStyle={{ background:'rgba(17,24,39,0.95)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <Box sx={{ display:'flex', flexDirection:'column', gap:0.75 }}>
                  {displayService.map((s, i) => (
                    <Box key={i} sx={{ display:'flex', alignItems:'center', gap:1 }}>
                      <Box sx={{ width:10, height:10, borderRadius:'50%', bgcolor:s.color, flexShrink:0 }} />
                      <Typography sx={{ fontSize:12.5, color:'text.secondary', flex:1 }}>{s.name}</Typography>
                      <Typography sx={{ fontSize:13, fontWeight:700 }}>{s.value}%</Typography>
                    </Box>
                  ))}
                </Box>
              </>
            )}
          </Card>
        </Grid>
      </Grid>

      {/* ── GST Due Dates + Weekly Activity + Activity Feed ─────────── */}
      <Grid container spacing={2.5} sx={{ mb:3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ p:2.5, height:300, display:'flex', flexDirection:'column' }}>
            <Box sx={{ display:'flex', alignItems:'center', gap:1, mb:2 }}>
              <AccountBalanceIcon sx={{ fontSize:18, color:'#10B981' }} />
              <Typography sx={{ fontWeight:700, fontSize:15 }}>GST Due Dates</Typography>
            </Box>
            <Box sx={{ flex:1, overflowY:'auto', display:'flex', flexDirection:'column', gap:1 }}>
              {displayGSTDueDates.map((d, idx) => {
                const color = ['#6366F1', '#06B6D4', '#F59E0B', '#10B981', '#EF4444'][idx % 5];
                return (
                <Box key={`${d.label}-${d.dueDate}`} onClick={() => navigate('/app/gst')} sx={{ display:'flex', alignItems:'center', gap:1.5, p:1.25, borderRadius:2, border:`1px solid ${color}25`, bgcolor:`${color}08`, cursor:'pointer', transition:'all 0.15s', '&:hover':{ borderColor:`${color}50` } }}>
                  <Box sx={{ width:44, textAlign:'center', flexShrink:0 }}>
                    <Typography sx={{ fontSize:13, fontWeight:800, color, fontFamily:"'JetBrains Mono',monospace" }}>{d.date}</Typography>
                  </Box>
                  <Box sx={{ flex:1 }}>
                    <Typography sx={{ fontSize:12.5, fontWeight:600 }}>{d.label}</Typography>
                    <Typography sx={{ fontSize:11, color:'text.secondary' }}>{d.clients} clients affected</Typography>
                  </Box>
                  <Chip label={d.clients} size="small" sx={{ bgcolor:`${color}15`, color, fontWeight:700, fontSize:11, minWidth:26 }} />
                </Box>
              );})}
              {!displayGSTDueDates.length && (
                <Box sx={{ p:2, textAlign:'center' }}>
                  <Typography sx={{ fontSize:13, color:'text.secondary' }}>No GST due dates found. Add GST filing or generate compliance calendar.</Typography>
                </Box>
              )}
            </Box>
            <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => navigate('/app/gst')} sx={{ mt:1, fontWeight:600, fontSize:12 }}>View All Returns</Button>
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ p:2.5, height:300 }}>
            <Typography sx={{ fontWeight:700, fontSize:15, mb:0.5 }}>Weekly Activity</Typography>
            <Typography sx={{ fontSize:12, color:'text.secondary', mb:1.5 }}>Tasks & filings this week</Typography>
            {loading ? <Skeleton variant="rectangular" height={200} sx={{ borderRadius:2 }} /> : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={displayWeekly} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                  <XAxis dataKey="day" tick={{ fontSize:11, fill:chartColors.text, fontFamily:"'JetBrains Mono'" }} />
                  <YAxis tick={{ fontSize:11, fill:chartColors.text, fontFamily:"'JetBrains Mono'" }} />
                  <RT contentStyle={{ background:'rgba(17,24,39,0.95)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:8 }} />
                  <Bar dataKey="completed" name="Completed" fill="#6366F1" radius={[3,3,0,0]} />
                  <Bar dataKey="filings"   name="Filings"   fill="#06B6D4" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Card>
        </Grid>

        <Grid item xs={12} md={4}>
          <Card sx={{ p:0, height:300, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <Box sx={{ px:2.5, py:2, display:'flex', alignItems:'center', gap:1, borderBottom:`1px solid ${isDark?'rgba(241,245,249,0.06)':'rgba(15,23,42,0.07)'}` }}>
              <NotificationsActiveIcon sx={{ fontSize:18, color:'#6366F1' }} />
              <Typography sx={{ fontWeight:700, fontSize:15 }}>Activity Feed</Typography>
              <Chip label="Live" size="small" sx={{ ml:'auto', bgcolor:'rgba(16,185,129,0.1)', color:'#10B981', fontWeight:600 }} />
            </Box>
            <Box sx={{ flex:1, overflowY:'auto' }}>
              {loading
                ? Array(4).fill(0).map((_, i) => <Skeleton key={i} height={60} sx={{ mx:2, my:0.5, borderRadius:2 }} />)
                : displayNotifs.map((n, idx) => (
                  <Box key={n._id || n.id || idx} sx={{ px:2.5, py:1.25, display:'flex', gap:1.5, borderBottom:`1px solid ${isDark?'rgba(241,245,249,0.04)':'rgba(15,23,42,0.05)'}`, '&:hover':{ bgcolor:isDark?'rgba(241,245,249,0.02)':'rgba(15,23,42,0.02)' } }}>
                    <Box sx={{ width:8, height:8, borderRadius:'50%', bgcolor:notifColors[n.type]||'#6366F1', mt:0.75, flexShrink:0, opacity:n.read?0.3:1 }} />
                    <Box sx={{ flex:1, minWidth:0 }}>
                      <Typography sx={{ fontSize:12.5, fontWeight:n.read?400:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{n.title}</Typography>
                      <Typography sx={{ fontSize:11, color:'text.secondary', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{n.message}</Typography>
                      <Typography sx={{ fontSize:10, color:'text.disabled', fontFamily:"'JetBrains Mono',monospace" }}>{n.time || 'recently'}</Typography>
                    </Box>
                  </Box>
                ))}
              {!loading && displayNotifs.length === 0 && (
                <Box sx={{ p:3, textAlign:'center' }}>
                  <Typography sx={{ fontSize:13, color:'text.secondary' }}>No notifications yet</Typography>
                </Box>
              )}
            </Box>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardPage;
