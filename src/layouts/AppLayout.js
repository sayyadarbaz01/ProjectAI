import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/layout/Sidebar';
import TopNavbar from '@/components/layout/TopNavbar';
import GlobalSnackbar from '@/components/common/GlobalSnackbar';
import styles from './AppLayout.module.css';

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED_WIDTH = 72;

const AppLayout = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { sidebarOpen } = useSelector(state => state.theme);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box className={styles.root}>
      <Sidebar
        width={SIDEBAR_WIDTH}
        collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <Box
        component="main"
        className={`${styles.main} ${sidebarOpen ? styles.mainOpen : styles.mainClosed}`}>
        <TopNavbar onMobileMenuToggle={() => setMobileOpen(true)} />
        <Box className={styles.content}>
          <Outlet />
        </Box>
      </Box>
      <GlobalSnackbar />
    </Box>
  );
};

export default AppLayout;
