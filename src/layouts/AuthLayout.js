import React from 'react';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import styles from './AuthLayout.module.css';

const AuthLayout = ({ children }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  return (
    <Box className={`${styles.root} ${isDark ? styles.dark : styles.light}`}>
      <Box className={styles.circle1} />
      <Box className={styles.circle2} />
      <Box className={styles.content}>{children}</Box>
    </Box>
  );
};

export default AuthLayout;
