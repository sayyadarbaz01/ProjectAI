import React from 'react';
import { Box } from '@mui/material';

const LandingLayout = ({ children }) => (
  <Box sx={{ minHeight: '100vh', overflowX: 'hidden' }}>{children}</Box>
);

export default LandingLayout;
