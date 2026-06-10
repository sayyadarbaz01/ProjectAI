import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Box, Divider, Drawer, IconButton, List, ListItem, ListItemButton, ListItemIcon, ListItemText, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '@/redux/slices/authSlice';
import { toggleSidebar } from '@/redux/slices/themeSlice';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ContactsIcon from '@mui/icons-material/Contacts';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FolderSharedIcon from '@mui/icons-material/FolderShared';
import PaymentIcon from '@mui/icons-material/Payment';
import ForumIcon from '@mui/icons-material/Forum';
import AssessmentIcon from '@mui/icons-material/Assessment';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import LogoutIcon from '@mui/icons-material/Logout';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import styles from './Sidebar.module.css';

const navItems = [
  { label: 'SaaS MVP', path: '/app/saas-mvp', icon: RocketLaunchIcon, roles: ['SuperAdmin', 'Admin'] },
  { label: 'Dashboard', path: '/app/dashboard', icon: DashboardIcon },
  { label: 'Clients', path: '/app/clients', icon: ContactsIcon },
  { label: 'Lead Client', path: '/app/lead-clients', icon: PersonAddAlt1Icon },
  { label: 'Tax Automation', path: '/app/tax-automation', icon: AutoAwesomeIcon },
  { label: 'Documents', path: '/app/documents', icon: FolderSharedIcon },
  { label: 'Payments', path: '/app/payments', icon: PaymentIcon },
  { label: 'Communication', path: '/app/communication', icon: ForumIcon },
  { label: 'Reports', path: '/app/reports', icon: AssessmentIcon },
  { label: 'Admin', path: '/app/admin', icon: AdminPanelSettingsIcon, roles: ['SuperAdmin', 'Admin', 'Manager'] },
];

const SidebarContent = ({ collapsed, onClose }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const handleNav = (path) => { navigate(path); if (onClose) onClose(); };
  const visibleNavItems = navItems.filter((item) => !item.roles || item.roles.includes(user?.role) || user?.isSuperAdmin);

  return (
    <Box className={styles.root} style={{ background: isDark ? 'linear-gradient(180deg,#0D1117 0%,#0A0F1E 100%)' : 'linear-gradient(180deg,#FFFFFF 0%,#F8FAFC 100%)' }}>
      <Box className={`${styles.logo} ${collapsed ? styles.logoCollapsed : styles.logoExpanded}`}>
        <Box className={styles.logoIcon}><Typography sx={{ color: '#fff', fontWeight: 900 }}>T</Typography></Box>
        {!collapsed && <Box><Typography className={styles.title}>TaxFlow</Typography><Typography className={styles.subtitle}>AUTOMATION OS</Typography></Box>}
      </Box>
      <Divider sx={{ opacity: 0.35 }} />
      <Box className={styles.navWrapper}>
        <List dense disablePadding>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return <Tooltip key={item.path} title={collapsed ? item.label : ''} placement="right" arrow><ListItem disablePadding className={styles.menuItem} sx={{ px: collapsed ? 0 : 1, mb: 0.4 }}><ListItemButton onClick={() => handleNav(item.path)} className={styles.menuButton} sx={{ borderRadius: 2, background: active ? 'linear-gradient(135deg,rgba(99,102,241,0.16),rgba(6,182,212,0.10))' : 'transparent', justifyContent: collapsed ? 'center' : 'flex-start' }}><ListItemIcon sx={{ minWidth: collapsed ? 0 : 36, color: active ? '#6366F1' : 'text.secondary' }}><Icon fontSize="small" /></ListItemIcon>{!collapsed && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13, fontWeight: active ? 800 : 600 }} />}</ListItemButton></ListItem></Tooltip>;
          })}
        </List>
      </Box>
      <Divider sx={{ opacity: 0.35 }} />
      <Box className={styles.footer}>
        {!collapsed && user && <Box className={styles.userCard}><Avatar className={styles.userAvatar}>{user.avatar || 'U'}</Avatar><Box className={styles.userMeta}><Typography className={styles.userName}>{user.name}</Typography><Typography className={styles.userRole}>{user.role}</Typography></Box><IconButton size="small" onClick={() => dispatch(logout())}><LogoutIcon fontSize="small" /></IconButton></Box>}
        {collapsed && <Tooltip title="Logout" placement="right"><IconButton onClick={() => dispatch(logout())}><LogoutIcon fontSize="small" /></IconButton></Tooltip>}
      </Box>
    </Box>
  );
};

const Sidebar = ({ width, collapsedWidth, mobileOpen, onMobileClose }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { sidebarOpen } = useSelector((s) => s.theme);
  const dispatch = useDispatch();
  const currentWidth = sidebarOpen ? width : collapsedWidth;
  if (isMobile) return <Drawer variant="temporary" open={mobileOpen} onClose={onMobileClose} ModalProps={{ keepMounted: true }} sx={{ '& .MuiDrawer-paper': { width, boxSizing: 'border-box', border: 'none' } }}><SidebarContent collapsed={false} onClose={onMobileClose} /></Drawer>;
  return <Box style={{ position: 'fixed', left: 0, top: 0, bottom: 0, width: currentWidth, transition: 'width .25s ease', zIndex: 1200, overflow: 'hidden' }}><SidebarContent collapsed={!sidebarOpen} /><Box className={styles.toggleButton} onClick={() => dispatch(toggleSidebar())}>{sidebarOpen ? <ChevronLeftIcon fontSize="small" /> : <ChevronRightIcon fontSize="small" />}</Box></Box>;
};

export default Sidebar;
