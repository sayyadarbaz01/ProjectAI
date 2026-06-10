import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  AppBar,
  Toolbar,
  IconButton,
  Typography,
  Box,
  Badge,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  InputBase,
  Tooltip,
  Chip,
  useMediaQuery,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
} from '@mui/material';
import { useTheme, alpha } from '@mui/material/styles';
import { useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useLocation } from 'react-router-dom';
import MenuIcon from '@mui/icons-material/Menu';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LightModeIcon from '@mui/icons-material/LightMode';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import SettingsIcon from '@mui/icons-material/Settings';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import LockIcon from '@mui/icons-material/Lock';
import { toggleTheme } from '@/redux/slices/themeSlice';
import { logout } from '@/redux/slices/authSlice';
import { markAllAsRead, markAsRead } from '@/redux/slices/notificationSlice';
import { showSnackbar } from '@/redux/slices/uiSlice';

const pageTitles = {
  '/app/dashboard': 'Dashboard',
  '/app/itr': 'ITR Filing Workflow',
  '/app/gst': 'GST Return Management',
  '/app/tracking': 'Status Tracker',
  '/app/leads': 'CRM — Lead Management',
  '/app/clients': 'Client Management',
  '/app/documents': 'Document Management',
  '/app/whatsapp': 'WhatsApp Communication',
  '/app/reminders': 'Reminders & Automation',
  '/app/payments': 'Billing & Payments',
  '/app/ai-assistant': 'AI Tax Assistant',
  '/app/admin': 'Admin Dashboard',
};

const notifColors = {
  deadline: '#EF4444',
  payment: '#10B981',
  lead: '#6366F1',
  reminder: '#F59E0B',
  system: '#06B6D4',
  document: '#F59E0B',
};

const ChangePasswordDialog = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const [form, setForm] = useState({ current: '', newPass: '', confirm: '' });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.current) e.current = 'Required';
    if (!form.newPass || form.newPass.length < 8) e.newPass = 'Minimum 8 characters';
    if (form.newPass !== form.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    dispatch(showSnackbar({ message: 'Password changed successfully!', severity: 'success' }));
    setForm({ current: '', newPass: '', confirm: '' });
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ fontWeight: 700, fontFamily: "'Fraunces',serif" }}>
        Change Password
      </DialogTitle>
      <DialogContent
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '16px !important' }}
      >
        <TextField
          label="Current Password"
          type="password"
          fullWidth
          size="small"
          value={form.current}
          onChange={(e) => setForm((p) => ({ ...p, current: e.target.value }))}
          error={!!errors.current}
          helperText={errors.current}
        />
        <TextField
          label="New Password"
          type="password"
          fullWidth
          size="small"
          value={form.newPass}
          onChange={(e) => setForm((p) => ({ ...p, newPass: e.target.value }))}
          error={!!errors.newPass}
          helperText={errors.newPass}
        />
        <TextField
          label="Confirm New Password"
          type="password"
          fullWidth
          size="small"
          value={form.confirm}
          onChange={(e) => setForm((p) => ({ ...p, confirm: e.target.value }))}
          error={!!errors.confirm}
          helperText={errors.confirm}
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onClose} sx={{ fontWeight: 600 }}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSubmit} sx={{ fontWeight: 700 }}>
          Update Password
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const TopNavbar = ({ onMobileMenuToggle }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const { user } = useSelector((state) => state.auth);
  const { items: notifications, unreadCount } = useSelector((state) => state.notifications);
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [pwOpen, setPwOpen] = useState(false);
  const pageTitle = pageTitles[location.pathname] || 'Dashboard';

  const onSearch = () => {
    const q = query.trim();
    if (!q) return;
    navigate({ pathname: '/app/dashboard', search: `?q=${encodeURIComponent(q)}` });
  };

  useEffect(() => {
    if (location.pathname === '/app/dashboard') {
      const params = new URLSearchParams(location.search);
      setQuery(params.get('q') || '');
    }
  }, [location.pathname, location.search]);

  return (
    <>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          background: isDark ? alpha('#111827', 0.92) : alpha('#FFFFFF', 0.92),
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.06)' : 'rgba(15,23,42,0.08)'}`,
          color: isDark ? '#F1F5F9' : '#0F172A',
        }}
      >
        <Toolbar sx={{ gap: 1.5, px: { xs: 1.5, sm: 2 } }}>
          {isMobile && (
            <IconButton onClick={onMobileMenuToggle} size="small" sx={{ color: 'text.secondary' }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography
            variant="h6"
            sx={{
              fontWeight: 700,
              fontSize: { xs: 15, sm: 17 },
              color: 'text.primary',
              flex: isMobile ? 1 : 'unset',
            }}
          >
            {pageTitle}
          </Typography>

      

          <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <Tooltip title={`Switch to ${isDark ? 'light' : 'dark'} mode`}>
              <IconButton
                size="small"
                onClick={() => dispatch(toggleTheme())}
                sx={{ color: 'text.secondary' }}
              >
                {isDark ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
            <Tooltip title="Notifications">
              <IconButton
                size="small"
                onClick={(e) => setNotifAnchor(e.currentTarget)}
                sx={{ color: 'text.secondary' }}
              >
                <Badge badgeContent={unreadCount} color="error" max={9}>
                  <NotificationsIcon fontSize="small" />
                </Badge>
              </IconButton>
            </Tooltip>
            <Box
              onClick={(e) => setAnchorEl(e.currentTarget)}
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                cursor: 'pointer',
                pl: 1,
                borderRadius: 2,
                py: 0.5,
                px: 1,
                '&:hover': {
                  background: isDark ? 'rgba(241,245,249,0.05)' : 'rgba(15,23,42,0.05)',
                },
                transition: 'all 0.2s ease',
              }}
            >
              <Avatar
                sx={{ width: 32, height: 32, bgcolor: '#6366F1', fontSize: 12, fontWeight: 700 }}
              >
                {user?.avatar || 'U'}
              </Avatar>
              {!isMobile && (
                <Box>
                  <Typography
                    sx={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2, color: 'text.primary' }}
                  >
                    {user?.name || 'User'}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: 11,
                      color: 'text.secondary',
                      fontFamily: "'JetBrains Mono',monospace",
                    }}
                  >
                    {user?.role}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
        </Toolbar>
      </AppBar>

      {/* User Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        PaperProps={{
          sx: {
            mt: 1,
            minWidth: 220,
            borderRadius: 2,
            border: isDark ? '1px solid rgba(241,245,249,0.08)' : '1px solid rgba(15,23,42,0.08)',
          },
        }}
      >
        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 38, height: 38, bgcolor: '#6366F1', fontWeight: 700 }}>
            {user?.avatar}
          </Avatar>
          <Box>
            <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{user?.name}</Typography>
            <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{user?.email}</Typography>
          </Box>
        </Box>
        <Divider />
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            navigate('/app/admin');
          }}
          sx={{ gap: 1.5, fontSize: 13, py: 1.25 }}
        >
          <PersonIcon fontSize="small" /> View Profile
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            navigate('/app/saas-mvp');
          }}
          sx={{ gap: 1.5, fontSize: 13, py: 1.25 }}
        >
          <SettingsIcon fontSize="small" /> SaaS Settings
        </MenuItem>
        <MenuItem
          onClick={() => {
            setAnchorEl(null);
            setPwOpen(true);
          }}
          sx={{ gap: 1.5, fontSize: 13, py: 1.25 }}
        >
          <LockIcon fontSize="small" /> Change Password
        </MenuItem>
        <Divider />
        <MenuItem
          onClick={() => {
            dispatch(logout());
            setAnchorEl(null);
          }}
          sx={{ gap: 1.5, fontSize: 13, color: 'error.main', py: 1.25 }}
        >
          <LogoutIcon fontSize="small" /> Logout
        </MenuItem>
      </Menu>

      {/* Notifications Menu */}
      <Menu
        anchorEl={notifAnchor}
        open={Boolean(notifAnchor)}
        onClose={() => setNotifAnchor(null)}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
        PaperProps={{
          sx: {
            mt: 1,
            width: 380,
            borderRadius: 2,
            border: isDark ? '1px solid rgba(241,245,249,0.08)' : '1px solid rgba(15,23,42,0.08)',
            maxHeight: 500,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        <Box
          sx={{
            px: 2,
            py: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography sx={{ fontWeight: 700, fontSize: 15 }}>Notifications</Typography>
          {unreadCount > 0 && (
            <Typography
              onClick={() => dispatch(markAllAsRead())}
              sx={{
                fontSize: 12,
                color: '#6366F1',
                cursor: 'pointer',
                fontWeight: 500,
                '&:hover': { textDecoration: 'underline' },
              }}
            >
              Mark all read
            </Typography>
          )}
        </Box>
        <Divider />
        <Box sx={{ overflowY: 'auto', maxHeight: 400 }}>
          {notifications.map((n) => (
            <Box
              key={n.id}
              onClick={() => dispatch(markAsRead(n.id))}
              sx={{
                px: 2,
                py: 1.5,
                cursor: 'pointer',
                display: 'flex',
                gap: 1.5,
                background: !n.read
                  ? isDark
                    ? 'rgba(99,102,241,0.05)'
                    : 'rgba(99,102,241,0.03)'
                  : 'transparent',
                '&:hover': {
                  background: isDark ? 'rgba(241,245,249,0.04)' : 'rgba(15,23,42,0.03)',
                },
                borderBottom: `1px solid ${isDark ? 'rgba(241,245,249,0.04)' : 'rgba(15,23,42,0.05)'}`,
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: notifColors[n.type] || '#6366F1',
                  mt: 0.75,
                  flexShrink: 0,
                  opacity: n.read ? 0.3 : 1,
                }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 13, fontWeight: n.read ? 400 : 600 }}>
                  {n.title}
                </Typography>
                <Typography
                  sx={{ fontSize: 12, color: 'text.secondary', mt: 0.25, lineHeight: 1.4 }}
                >
                  {n.message}
                </Typography>
                <Typography sx={{ fontSize: 11, color: 'text.disabled', mt: 0.5 }}>
                  {n.time}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Menu>

      {/* Change Password Dialog */}
      <ChangePasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
};

ChangePasswordDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

TopNavbar.propTypes = {
  onMobileMenuToggle: PropTypes.func.isRequired,
};

export default TopNavbar;
